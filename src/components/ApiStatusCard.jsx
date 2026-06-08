const cardClass =
  'rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_24px_70px_rgba(148,163,184,0.18)] backdrop-blur-xl';

function ApiStatusCard({ status }) {
  const pillClass = status.success
    ? 'inline-flex rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-700'
    : 'inline-flex rounded-full bg-rose-100 px-4 py-2 text-sm font-semibold text-rose-700';

  return (
    <section className={cardClass}>
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
        Backend Connection
      </h2>
      <p className="mt-3 text-slate-600">{status.message}</p>
      <span className={`mt-4 ${pillClass}`}>
        {status.success ? 'Online' : 'Offline'}
      </span>
    </section>
  );
}

export default ApiStatusCard;
