import { Loader } from '@/components/ui/loader';

export default function RankingsLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader label="Calculando produtos" />
    </div>
  );
}
