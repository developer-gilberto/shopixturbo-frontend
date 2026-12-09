import Link from 'next/link';
import { MdOutlineErrorOutline } from 'react-icons/md';
import { Logo } from '@/components/ui/logo';
import { ResetPasswordForm } from '@/components/ui/reset-password-form';

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === 'string' ? params.token : '';

  return (
    <div className="flex flex-col items-center justify-center min-h-dvh p-4">
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="flex flex-col items-center justify-center gap-4 max-w-md bg-card-bg rounded-card border-card-border-strong shadow-card p-8 w-full">
          <Logo logoFull width={250} />

          <h2 className="text-primary-base text-3xl font-extrabold mt-4 text-center">
            Link inválido
          </h2>

          <div className="bg-alert-bg w-full text-alert-text font-bold flex gap-2 items-center rounded-card p-3">
            <MdOutlineErrorOutline className="text-xl shrink-0" />
            <p className="text-sm">
              O link de redefinição de senha é inválido ou está incompleto.
            </p>
          </div>

          <Link
            href="/forgot-password"
            className="bg-primary-base text-white font-bold w-full p-2 rounded-btn-input hover:bg-primary-hover cursor-pointer text-center"
          >
            Solicitar novo link
          </Link>

          <Link
            href="/"
            className="text-primary-base font-bold hover:text-primary-hover hover:underline cursor-pointer"
          >
            Voltar para o login
          </Link>
        </div>
      )}
    </div>
  );
}
