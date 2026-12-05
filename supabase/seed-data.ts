export const SEED = {
  settings: { authorised_signatory: 'N.SURESH', default_gst_rate: 9 },
  company: {
    name: 'BESMAK COMPONENTS (P) LTD',
    gstin: '33AAACB2531N1ZX',
    address_line1: 'NO :1, Ganesh Road,',
    address_line2: 'Nageshwara Rao Road Extn,',
    address_line3: 'Athipet , Chennai - 58',
    address_line4: '',
    billing_address: 'Besmak components(p) Ltd,\nNo:1,Ganesh Road,\nChennai-58.',
    shipping_address: '',
    reverse_charge_default: 'Yes' as const,
    notes: '',
  },
  products: [
    ['2FK250MH', 0.263], ['3MK10 CAP', 0.273], ['5F 200/250B.LOCK', 0.436], ['4M110 RIB', 0.263],
    ['4MK110NC003', 0.263], ['6FK121', 0.263], ['9FK121', 0.25], ['2FT250 FHCLBL', 0.622],
    ['3MK250MH', 0.313], ['3F350 FLAP', 0.473], ['2MW090FHCL CAP', 0.273],
  ].map(([description, rate]) => ({ description: description as string, hsn_code: '998852', rate: rate as number })),
  sampleQty: [100680, 176440, 387948, 13811, 127736, 59176, 60792, 126504, 144557, 70312, 134440],
  sampleInvoiceNo: 9,
  sampleInvoiceDate: '2026-09-27',
}
