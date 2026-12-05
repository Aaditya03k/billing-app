import { Document, Font, Page, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { calcLine, round2 } from '../lib/calc'
import { fmtComma, fmtDate, fmtSig } from '../lib/format'
import { SUPPLIER } from '../lib/supplier'
import { MAX_ROWS } from '../lib/types'
import type { Company, Invoice, InvoiceItem, Settings } from '../lib/types'
import { amountInWords } from '../lib/words'

export interface InvoicePdfProps {
  settings: Settings
  company: Company
  invoice: Invoice
  items: InvoiceItem[]
}

// Never hyphenate words (e.g. RUPEES)
Font.registerHyphenationCallback((w) => [w])

/*
 * Replica of the reference sheet. Coordinates are in the reference's own pixel
 * units (frame spans x 78..868, y 85..1117) and are scaled to A4.
 */
const OX = 78
const OY = 85
const BOX_W = 790
const BOX_H = 1032
const PAGE_W = 595.28
const MARGIN_X = 40
const K = (PAGE_W - 2 * MARGIN_X) / BOX_W
const X = (px: number) => (px - OX) * K
const Y = (px: number) => (px - OY) * K

const TB = 'Times-Bold'
const TR = 'Times-Roman'
const HB = 'Helvetica-Bold'
const HR = 'Helvetica'

// table geometry
const COL = [78, 113, 367, 428, 498, 558, 622, 685, 760, 868] // Sl | Desc | HSN | Qty | Conv | Amount | CGST | SGST | Amount(Rs)
const ROW0 = 620
const PITCH = (958 - 620) / MAX_ROWS
// Excel "General" display widths per column (significant digits) as in the printed sheet
const SIG = { amount: 7, cgst: 6, sgst: 7, total: 10 }

const LINE = '0.9pt solid #000'
const H = (x1: number, x2: number, y: number) => (
  <View style={{ position: 'absolute', left: X(x1), top: Y(y), width: (x2 - x1) * K, borderTop: LINE }} />
)
const V = (x: number, y1: number, y2: number) => (
  <View style={{ position: 'absolute', left: X(x), top: Y(y1), height: (y2 - y1) * K, borderLeft: LINE }} />
)

interface TProps {
  x1: number; x2: number; y1: number; y2: number
  children?: ReactNode
  align?: 'left' | 'center' | 'right'
  valign?: 'flex-start' | 'center' | 'flex-end'
  font?: string
  size?: number
  padX?: number
  lineHeight?: number
}
function T({ x1, x2, y1, y2, children, align = 'center', valign = 'center', font = TR, size = 8, padX = 2, lineHeight }: TProps) {
  return (
    <View
      style={{
        position: 'absolute', left: X(x1), top: Y(y1), width: (x2 - x1) * K, height: (y2 - y1) * K,
        justifyContent: valign, paddingHorizontal: padX * K,
      }}
    >
      <Text style={{ fontFamily: font, fontSize: size, textAlign: align, lineHeight }}>{children}</Text>
    </View>
  )
}

export function InvoicePdf({ settings, company, invoice, items }: InvoicePdfProps) {
  const rate = settings.default_gst_rate
  const rows = Array.from({ length: MAX_ROWS }, (_, i) => {
    const it = items.find((x) => x.sl_no === i + 1)
    return { sl: i + 1, it, c: calcLine(it?.qty ?? 0, it?.rate ?? 0, rate) }
  })
  const taxable = rows.reduce((a, r) => a + r.c.amount, 0)
  const tax = rows.reduce((a, r) => a + r.c.cgst + r.c.sgst, 0)
  const totalTax = round2(tax)
  const invoiceValue = round2(taxable + tax)

  const custLines = [company.address_line1, company.address_line2, company.address_line3, company.address_line4].filter(Boolean)
  const custRows = [{ t: company.name, bold: true }, ...custLines.map((t) => ({ t, bold: false })), { t: `GSTIN :${company.gstin}`, bold: false }]
  const step = custRows.length > 5 ? 90 / (custRows.length - 1) : 22.5
  const supplierRows = [SUPPLIER.name, ...SUPPLIER.addressLines, `Email:${SUPPLIER.email}`]

  const frame: ReactNode[] = [
    H(78, 868, 175), H(78, 620, 200), H(620, 840, 198), H(620, 840, 220), H(620, 840, 243),
    H(78, 868, 312), H(78, 868, 330), H(78, 868, 357), H(78, 868, 470),
    H(330, 868, 494), H(330, 868, 515), H(330, 868, 537), H(78, 330, 512), H(78, 330, 540),
    H(78, 868, 565), H(78, 868, ROW0), H(78, 868, 958), H(78, 868, 978),
    H(78, 868, 1046), H(620, 868, 1002), H(553, 868, 1024), H(553, 868, 1099),
    V(330, 176, 312), V(620, 176, 312), V(685, 198, 243), V(840, 198, 243),
    V(330, 330, 565), V(553, 330, 565),
    ...COL.slice(1, -1).map((x) => V(x, 565, 978)),
    V(195, 978, 1046), V(620, 978, 1024), V(760, 978, 1046), V(553, 1024, 1117),
    // CGST / SGST cells are boxed row by row in the reference
    ...Array.from({ length: MAX_ROWS - 1 }, (_, i) => H(COL[6], COL[8], ROW0 + PITCH * (i + 1))),
  ]

  return (
    <Document title={`Invoice ${invoice.invoice_no}`}>
      <Page size="A4" style={{ paddingTop: 45, paddingLeft: MARGIN_X, backgroundColor: '#fff' }}>
        <View style={{ width: BOX_W * K, height: BOX_H * K, border: LINE }}>
          {frame.map((el, i) => <View key={i}>{el}</View>)}

          {/* title */}
          <T x1={78} x2={868} y1={85} y2={107} font={TB} size={10.5}>TAX INVOICE</T>
          <T x1={78} x2={868} y1={107} y2={130} font={TB} size={9}>( Rule 7, Section 31 )</T>
          <T x1={78} x2={868} y1={130} y2={152} font={TB} size={9.5}>{SUPPLIER.name}</T>
          <T x1={620} x2={795} y1={153} y2={175} font={HB} size={8.5} align="right">{invoice.copy_label}</T>

          {/* supplier / gstin / no & date */}
          <T x1={78} x2={330} y1={176} y2={200} font={TB} size={9.5}>Supplier Name & Address</T>
          <T x1={330} x2={620} y1={176} y2={200} font={TB} size={9.5}>{`GSTIN:${SUPPLIER.gstin}`}</T>
          {supplierRows.map((t, i) => (
            <T key={i} x1={80} x2={330} y1={197 + 23 * i} y2={220 + 23 * i} font={TB} size={8} align="left">{t}</T>
          ))}
          <T x1={620} x2={685} y1={198} y2={220} font={TB} size={9} align="left" padX={3}>No</T>
          <T x1={685} x2={840} y1={198} y2={220} font={TB} size={9.5}>{String(invoice.invoice_no)}</T>
          <T x1={620} x2={685} y1={220} y2={243} font={TB} size={9} align="left" padX={3}>Date :</T>
          <T x1={685} x2={840} y1={220} y2={243} font={TB} size={9.5}>{fmtDate(invoice.invoice_date)}</T>

          {/* customer / billing / shipping */}
          <T x1={78} x2={330} y1={330} y2={357} font={TB} size={9.5}>Customer Name & GSTIN Details</T>
          <T x1={330} x2={553} y1={330} y2={357} font={TB} size={9.5}>Billing Address</T>
          <T x1={553} x2={868} y1={330} y2={357} font={TB} size={9.5}>Shipping Address</T>
          {custRows.map((r, i) => (
            <T key={i} x1={78} x2={330} y1={368 + step * i - 11} y2={368 + step * i + 11} font={r.bold ? TB : TR} size={7.5}>{r.t}</T>
          ))}
          <T x1={330} x2={553} y1={360} y2={468} font={HR} size={8.5} align="left" valign="flex-start" padX={5} lineHeight={1.35}>{invoice.billing_address}</T>
          <T x1={553} x2={868} y1={360} y2={468} font={HR} size={8.5} align="left" valign="flex-start" padX={5} lineHeight={1.35}>{invoice.shipping_address}</T>

          {/* reverse charge / transport */}
          <T x1={78} x2={330} y1={470} y2={512} size={6.8}>{'Whether the tax is payable on reverse charge :\nYes/ No'}</T>
          <T x1={78} x2={330} y1={512} y2={540} size={8}>{invoice.reverse_charge}</T>
          {([
            ['Date & Time Of Preparation :', invoice.prepared_at, 470, 494],
            ['Date & Time Of Removal :', invoice.removed_at, 494, 515],
            ['Mode Of Transportation :', invoice.transport_mode, 515, 537],
            ['Vehicle Regn. No :', invoice.vehicle_no, 537, 565],
          ] as const).map(([label, val, a, b]) => (
            <View key={label}>
              <T x1={330} x2={553} y1={a} y2={b} size={6.8} align="left" padX={2}>{label}</T>
              <T x1={553} x2={868} y1={a} y2={b} size={7.5} align="left" padX={5}>{val}</T>
            </View>
          ))}

          {/* table header */}
          <T x1={COL[0]} x2={COL[1]} y1={565} y2={ROW0} font={TB} size={9} padX={1}>{'Sl\nNo'}</T>
          <T x1={COL[1]} x2={COL[2]} y1={565} y2={ROW0} font={TB} size={9} padX={6}>Description And Specification Of Goods/Services</T>
          <T x1={COL[2]} x2={COL[3]} y1={565} y2={ROW0} font={TB} size={6} padX={0}>{'HSN\nNo/Servic\ne Code'}</T>
          <T x1={COL[3]} x2={COL[4]} y1={565} y2={ROW0} font={TB} size={8.5} padX={1}>{'Qty\nWith\nUnit'}</T>
          <T x1={COL[4]} x2={COL[5]} y1={565} y2={ROW0} font={TB} size={7} padX={0} valign="flex-end">{'Conver\nsion'}</T>
          <T x1={COL[5]} x2={COL[6]} y1={565} y2={ROW0} font={TB} size={8} padX={0} valign="flex-end">Amount</T>
          <T x1={COL[6]} x2={COL[7]} y1={565} y2={ROW0} font={HR} size={7.5} padX={0}>{`CGST\n@ ${rate}%`}</T>
          <T x1={COL[7]} x2={COL[8]} y1={565} y2={ROW0} font={TB} size={8} padX={0}>{`SGST @\n${rate}%`}</T>
          <T x1={COL[8]} x2={COL[9]} y1={565} y2={ROW0} font={TB} size={9.5}>{'Amount\n( Rs )'}</T>

          {/* 15 item rows */}
          {rows.map(({ sl, it, c }, i) => {
            const y1 = ROW0 + PITCH * i
            const y2 = y1 + PITCH
            const R = (k: number, txt: string, align: 'left' | 'center' | 'right' = 'right') => (
              <T x1={COL[k]} x2={COL[k + 1]} y1={y1} y2={y2} font={TB} size={7.5} align={align} padX={2}>{txt}</T>
            )
            return (
              <View key={sl}>
                {R(0, String(sl), 'left')}
                {it && R(1, it.description, 'center')}
                {it && R(2, it.hsn_code, 'center')}
                {it && R(3, fmtSig(it.qty, 10), 'center')}
                {it && R(4, fmtSig(it.rate, 6))}
                {R(5, it ? fmtSig(c.amount, SIG.amount) : '0')}
                {R(6, it ? fmtSig(c.cgst, SIG.cgst) : '0')}
                {R(7, it ? fmtSig(c.sgst, SIG.sgst) : '0')}
                {R(8, it ? fmtSig(c.total, SIG.total) : '0')}
              </View>
            )
          })}

          {/* grand total */}
          <T x1={COL[8]} x2={COL[9]} y1={958} y2={978} font={HB} size={9.5} align="right" padX={3}>{fmtComma(invoiceValue)}</T>

          {/* words + totals */}
          <T x1={78} x2={195} y1={978} y2={1046} size={7} padX={4}>{'Invoice Value In\nWords.'}</T>
          <T x1={195} x2={620} y1={978} y2={1046} font={TB} size={7} padX={8}>{amountInWords(invoiceValue)}</T>
          <T x1={620} x2={760} y1={978} y2={1002} size={7}>Total Taxable Amount</T>
          <T x1={760} x2={868} y1={978} y2={1002} font={HB} size={9} align="right" padX={3}>{fmtComma(taxable)}</T>
          <T x1={620} x2={760} y1={1002} y2={1024} size={7}>Total Tax</T>
          <T x1={760} x2={868} y1={1002} y2={1024} font={HB} size={9} align="right" padX={3}>{fmtComma(totalTax)}</T>
          <T x1={553} x2={760} y1={1024} y2={1046} font={TB} size={7}>Total Invoice Value.</T>
          <T x1={760} x2={868} y1={1024} y2={1046} font={TB} size={7} align="right" padX={3}>{fmtComma(invoiceValue)}</T>

          {/* signature */}
          <T x1={553} x2={868} y1={1046} y2={1099} font={HR} size={9}>{settings.authorised_signatory}</T>
          <T x1={553} x2={868} y1={1099} y2={1117} font={TB} size={8.5}>Authorised Signatory</T>
        </View>
      </Page>
    </Document>
  )
}
