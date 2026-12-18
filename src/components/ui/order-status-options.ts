export const ORDER_STATUSES: { value: string; label: string }[] = [
  { value: 'UNPAID', label: 'Pedidos ainda não pagos' },
  {
    value: 'INVOICE_PENDING',
    label: 'Pedidos com pagamento aprovado (fatura pendente)',
  },
  { value: 'READY_TO_SHIP', label: 'Pedidos aprovados (prontos para envio)' },
  {
    value: 'PROCESSED',
    label: 'Pedidos sendo processados pela transportadora',
  },
  { value: 'SHIPPED', label: 'Pedidos enviados (em trânsito)' },
  {
    value: 'COMPLETED',
    label: 'Pedidos concluídos (entregue e confirmado)',
  },
  { value: 'IN_CANCEL', label: 'Pedidos em cancelamento' },
  { value: 'CANCELLED', label: 'Pedidos cancelados' },
];

export const DEFAULT_ORDER_STATUS = 'READY_TO_SHIP';

export const INTERVAL_DAYS_OPTIONS: { value: string; label: string }[] = [
  { value: '1', label: 'Hoje' },
  { value: '7', label: 'Últimos 7 dias' },
  { value: '15', label: 'Últimos 15 dias' },
  { value: '30', label: 'Últimos 30 dias' },
];

export const DEFAULT_INTERVAL_DAYS = '1';
