import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";

function sanitizeOrderForClient<
  T extends {
    id: string;
    orderCode: string | null;
    title: string;
    totalPrice: unknown;
    status: string;
    startDate: Date;
    dueDate: Date | null;
    fileLink: string | null;
    createdAt: Date;
    updatedAt: Date;
    customer?: { displayName: string };
  }
>(order: T) {
  return {
    id: order.id,
    orderCode: order.orderCode,
    title: order.title,
    totalPrice: Number(order.totalPrice),
    status: order.status,
    startDate: order.startDate,
    dueDate: order.dueDate,
    // ส่งลิงก์ไฟล์ให้ลูกค้าเฉพาะเมื่องานสถานะ "ส่งมอบแล้ว" เท่านั้น
    fileLink: order.status === "DELIVERED" ? order.fileLink : null,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    customer: order.customer ? { displayName: order.customer.displayName } : undefined,
  };
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = consumeRateLimit("client-order-lookup", ip, 30, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "มีการค้นหาถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง" },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const query = String(body.query || body.lineUid || body.orderCode || body.search || "").trim();

    if (!query) {
      return NextResponse.json(
        { error: "กรุณาระบุ รหัสออเดอร์ (เช่น HW-2401) หรือ เบอร์โทรศัพท์" },
        { status: 400 }
      );
    }

    const sanitized = query.slice(0, 100);
    const upperCode = sanitized.toUpperCase();

    // 0. Built-in read-only demo orders for portfolio / recruiter walkthroughs
    const DEMO_ORDERS: Record<string, {
      id: string;
      orderCode: string;
      title: string;
      totalPrice: number;
      status: "PENDING_DEPOSIT" | "IN_PROGRESS" | "DELIVERED";
      startDate: string;
      dueDate: string;
      fileLink: string | null;
      updatedAt: string;
      customer: { displayName: string };
    }> = {
      "TF-DEMO01": {
        id: "demo-order-01",
        orderCode: "TF-DEMO01",
        title: "SME Financial KPI Dashboard & Automated Cashflow Model",
        totalPrice: 3500,
        status: "IN_PROGRESS",
        startDate: "2026-12-20T09:00:00.000Z",
        dueDate: "2026-12-30T17:00:00.000Z",
        fileLink: null,
        updatedAt: new Date().toISOString(),
        customer: { displayName: "Demo Client (SME Operations)" },
      },
      "TF-DEMO02": {
        id: "demo-order-02",
        orderCode: "TF-DEMO02",
        title: "Quarterly Sales Pipeline & Inventory Reconciliation Sheet",
        totalPrice: 2800,
        status: "DELIVERED",
        startDate: "2026-12-10T09:00:00.000Z",
        dueDate: "2026-12-18T17:00:00.000Z",
        fileLink: "https://github.com/makunginwork/taskflow-studio",
        updatedAt: new Date().toISOString(),
        customer: { displayName: "Demo Client (Retail Ops)" },
      },
      "TF-DEMO03": {
        id: "demo-order-03",
        orderCode: "TF-DEMO03",
        title: "Standard Operating Procedure (SOP) & Executive Deck",
        totalPrice: 2200,
        status: "PENDING_DEPOSIT",
        startDate: "2026-12-24T09:00:00.000Z",
        dueDate: "2027-01-05T17:00:00.000Z",
        fileLink: null,
        updatedAt: new Date().toISOString(),
        customer: { displayName: "Demo Client (Operations)" },
      },
    };

    if (DEMO_ORDERS[upperCode]) {
      return NextResponse.json([DEMO_ORDERS[upperCode]], { status: 200 });
    }

    // 1. ค้นหาโดยตรงจาก Order Code (เช่น HW-2401 หรือเลข 4 หลัก 2401)
    const matchedByCode = await prisma.order.findFirst({
      where: {
        OR: [
          { orderCode: upperCode },
          ...( /^\d{4}$/.test(upperCode) ? [{ orderCode: `HW-${upperCode}` }] : [] ),
          { id: sanitized },
        ],
      },
      include: {
        customer: {
          select: { displayName: true },
        },
      },
    });

    if (matchedByCode) {
      return NextResponse.json([sanitizeOrderForClient(matchedByCode)], { status: 200 });
    }

    // 2. ค้นหาจากเบอร์โทรศัพท์หรือ LINE UID (ไม่ค้นจากชื่อเล่น เพื่อป้องกันการเดาชื่อดูงานคนอื่น)
    const normalizedPhone = sanitized.replace(/[-\s]/g, "");
    const customers = await prisma.customer.findMany({
      where: {
        OR: [
          ...(normalizedPhone.length >= 9
            ? [{ phone: sanitized }, { phone: normalizedPhone }]
            : []),
          { lineUid: sanitized },
        ],
      },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          include: {
            customer: {
              select: { displayName: true },
            },
          },
        },
      },
    });

    const orders = customers.flatMap((c) => c.orders).map(sanitizeOrderForClient);
    return NextResponse.json(orders, { status: 200 });
  } catch (error) {
    console.error("Client orders error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการค้นหาสถานะงาน" },
      { status: 500 }
    );
  }
}
