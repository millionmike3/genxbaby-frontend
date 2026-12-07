import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import nodemailer from "nodemailer";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let savedMessageId: string | undefined;

  try {
    const body = await req.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    const inquiryType =
      body.inquiryType === "purchase" ? "purchase" : "investor";

    if (!name || !email || !message) {
      return NextResponse.json(
        { ok: false, error: "All fields are required." },
        { status: 400 }
      );
    }

    if (
      name.length > 100 ||
      email.length > 254 ||
      message.length > 5000 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { ok: false, error: "Please provide valid information." },
        { status: 400 }
      );
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_EMAIL_PASSWORD;

    if (!adminEmail || !adminPassword) {
      console.error("Contact API: Gmail credentials missing.");

      return NextResponse.json(
        { ok: false, error: "Email service is not configured." },
        { status: 500 }
      );
    }

    const prisma = await getPrisma();

    const savedMessage = await prisma.adminMessage.create({
      data: {
        name,
        email,
        message: `[${inquiryType.toUpperCase()} INQUIRY]\n\n${message}`,
      },
    });

    savedMessageId = savedMessage.id;

    console.log("Contact inquiry saved:", savedMessageId, inquiryType);

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: adminEmail,
        pass: adminPassword.replace(/\s/g, ""),
      },
    });

    await transporter.verify();

    const emailResult = await transporter.sendMail({
      from: adminEmail,
      to: adminEmail,
      replyTo: email,
      subject:
        inquiryType === "purchase"
          ? `GenXBaby Owner/Admin Purchase Inquiry - ${name}`
          : `GenXBaby Investor Inquiry - ${name}`,
      text: `
GENXBABY WEBSITE INQUIRY

Inquiry Type: ${inquiryType.toUpperCase()}

Name: ${name}

Email: ${email}

Message:
${message}

Database Message ID: ${savedMessageId}
      `,
    });

    console.log("Contact email accepted:", emailResult.messageId);

    return NextResponse.json({
      ok: true,
      saved: true,
      emailSent: true,
      inquiryType,
    });

  } catch (error) {
    console.error("CONTACT API ERROR:", {
      messageId: savedMessageId,
      error,
    });

    return NextResponse.json(
      {
        ok: false,
        saved: Boolean(savedMessageId),
        error: savedMessageId
          ? "Your inquiry was saved, but its email notification failed."
          : "Your inquiry could not be submitted. Please try again.",
      },
      { status: 500 }
    );
  }
}
