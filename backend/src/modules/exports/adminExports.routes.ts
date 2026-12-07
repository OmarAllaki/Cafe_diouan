import { Router } from 'express';
import { OrderStatus } from '@prisma/client';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { DateTime } from 'luxon';
import { prisma } from '../../lib/prisma';
import { getCafeSettings } from '../settings/settings.service';
import { resolvePeriod } from '../../utils/period';
import { decimalToString } from '../../serializers';

export const adminExportsRouter = Router();

async function fetchOrdersForExport(query: {
  period?: string;
  from?: string;
  to?: string;
  status?: string;
}) {
  const settings = await getCafeSettings();
  const tz = settings.timezone || 'Africa/Casablanca';
  const period = resolvePeriod(query.period, query.from, query.to, tz);
  const statusFilter =
    query.status && Object.values(OrderStatus).includes(query.status as OrderStatus)
      ? (query.status as OrderStatus)
      : undefined;

  const orders = await prisma.order.findMany({
    where: {
      createdAt: {
        gte: period.startUtc,
        lt: period.endUtc,
      },
      ...(statusFilter ? { status: statusFilter } : {}),
    },
    include: {
      items: true,
      client: { select: { firstName: true, lastName: true, username: true, email: true } },
    },
    orderBy: { arrivalAt: 'asc' },
  });

  return { settings, period, orders, tz };
}

adminExportsRouter.get('/orders.xlsx', async (req, res, next) => {
  try {
    const { period, orders, tz } = await fetchOrdersForExport({
      period: req.query.period as string | undefined,
      from: req.query.from as string | undefined,
      to: req.query.to as string | undefined,
      status: req.query.status as string | undefined,
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Commandes');

    sheet.columns = [
      { header: 'Code', key: 'code', width: 20 },
      { header: 'Statut', key: 'status', width: 14 },
      { header: 'Client', key: 'client', width: 24 },
      { header: 'Identifiant', key: 'username', width: 20 },
      { header: 'Arrivée', key: 'arrivalAt', width: 20 },
      { header: 'Personnes', key: 'partySize', width: 12 },
      { header: 'Produits', key: 'items', width: 42 },
      { header: 'Total (MAD)', key: 'total', width: 14 },
      { header: 'Créée le', key: 'createdAt', width: 20 },
    ];

    sheet.getRow(1).font = { bold: true };

    for (const o of orders) {
      sheet.addRow({
        code: o.code,
        status: o.status,
        client: `${o.client.firstName} ${o.client.lastName}`,
        username: o.client.username,
        arrivalAt: DateTime.fromJSDate(o.arrivalAt, { zone: tz }).toFormat('dd/MM/yyyy HH:mm'),
        partySize: o.partySize ?? '',
        items: o.items.map((i) => `${i.quantity}x ${i.productName}`).join(', '),
        total: decimalToString(o.totalAmount) ?? 'N/A',
        createdAt: DateTime.fromJSDate(o.createdAt, { zone: tz }).toFormat('dd/MM/yyyy HH:mm'),
      });
    }

    const fileDate = DateTime.now().setZone(tz).toFormat('yyyyLLdd');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="commandes-diouan-${fileDate}.xlsx"`
    );
    res.setHeader('X-Export-Period', `${period.from}_${period.to}`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

adminExportsRouter.get('/orders.pdf', async (req, res, next) => {
  try {
    const { settings, period, orders, tz } = await fetchOrdersForExport({
      period: req.query.period as string | undefined,
      from: req.query.from as string | undefined,
      to: req.query.to as string | undefined,
      status: req.query.status as string | undefined,
    });

    const fileDate = DateTime.now().setZone(tz).toFormat('yyyyLLdd');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="rapport-diouan-${fileDate}.pdf"`
    );

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    doc.pipe(res);

    doc.fontSize(18).text(`${settings.name} – Rapport des commandes`, { align: 'left' });
    doc.fontSize(10).text(`Période : ${period.from} au ${period.to} (${tz})`);
    doc.text(`Total commandes : ${orders.length}`);
    doc.moveDown();

    if (orders.length === 0) {
      doc.fontSize(11).text('Aucune commande sur cette période.');
    } else {
      for (const o of orders) {
        const arrivalStr = DateTime.fromJSDate(o.arrivalAt, { zone: tz }).toFormat('dd/MM HH:mm');
        const totalStr = decimalToString(o.totalAmount);
        const itemsStr = o.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ');
        doc
          .fontSize(10)
          .text(
            `${o.code} | ${o.status} | ${o.client.firstName} ${o.client.lastName} | Arrivée ${arrivalStr}${
              totalStr ? ` | ${totalStr} MAD` : ''
            }`
          );
        doc.fontSize(9).fillColor('#555555').text(`   ${itemsStr}`).fillColor('#000000');
        doc.moveDown(0.4);
      }
    }

    doc.end();
  } catch (err) {
    next(err);
  }
});
