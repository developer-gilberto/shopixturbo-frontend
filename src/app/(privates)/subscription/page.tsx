import { SubscriptionPanel } from '@/components/subscription/subscription-panel';
import { verifySession } from '@/lib/dal';
import { getSubscriptionSnapshot } from '@/lib/subscription-data';

export const metadata = {
  title: 'Assinatura',
};

export default async function SubscriptionPage() {
  await verifySession();
  const subscription = await getSubscriptionSnapshot();

  return (
    <div className="space-y-6">
      <section className="rounded-card bg-card-bg p-6 shadow-card">
        <h1 className="text-2xl font-extrabold text-heading">
          ASSINATURA E COBRANÇA
        </h1>
        <p className="mt-2 text-sm text-body">
          A assinatura mensal libera o acesso ao dashboard, produtos e pedidos.
          Você pode assinar ou gerenciar seu plano a qualquer momento.
        </p>
      </section>

      <SubscriptionPanel snapshot={subscription} />
    </div>
  );
}
