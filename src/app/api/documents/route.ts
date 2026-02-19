import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const documents = await prisma.document.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(documents);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const allowedTypes = [
    "application/pdf",
    "application/epub+zip",
  ];

  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json(
      { error: "Only PDF and EPUB files are supported" },
      { status: 400 }
    );
  }

  const fileType = file.type === "application/pdf" ? "pdf" : "epub";
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  // Create user upload directory
  const uploadDir = path.join(process.cwd(), "public", "uploads", session.user.id);
  await mkdir(uploadDir, { recursive: true });

  // Generate unique filename
  const uniqueName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
  const filePath = path.join(uploadDir, uniqueName);
  await writeFile(filePath, buffer);

  const relativePath = `/uploads/${session.user.id}/${uniqueName}`;

  // Create document record
  const document = await prisma.document.create({
    data: {
      title: file.name.replace(/\.(pdf|epub)$/i, ""),
      fileName: file.name,
      fileType,
      filePath: relativePath,
      fileSize: file.size,
      userId: session.user.id,
    },
  });

  return NextResponse.json(document, { status: 201 });
}
