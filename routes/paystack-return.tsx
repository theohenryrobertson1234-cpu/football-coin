import { createFileRoute } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, LoaderCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGame } from '@/game/state';
import { verifyPaystackPayment } from '@/game/backend';

type ReturnStatus = 'checking' | 'paid' | 'pending' | 'failed' | 'cancelled' | 'error';

export const Route = createFileRoute('/paystack-return')({
  head: () => ({ meta: [
    { title: 'Paystack payment status — Football Coin' },
    { name: 'description', content: 'Securely verify your Football Coin booster payment.' },
    { name: 'robots', content: 'noindex,nofollow' },
  ] }),
  component: PaystackReturn,
});

function PaystackReturn() {
  const { refreshPlayerData, refreshWallet } = useGame();
  const [status, setStatus] = useState<ReturnStatus>('checking');
  const [message, setMessage] = useState('Checking your payment with Paystack…');
  const [checking, setChecking] = useState(false);
  const started = useRef(false);
  const requestLock = useRef(false);

  const checkPayment = useCallback(async () => {
    if (requestLock.current) return;
    requestLock.current = true;
    setChecking(true);
    setStatus('checking');
    setMessage('Checking your payment with Paystack…');
    try {
      const params = new URLSearchParams(window.location.search);
      const reference = params.get('reference') || params.get('trxref');
      if (!reference) {
        setStatus('cancelled');
        setMessage('No payment reference was returned. No booster has been activated.');
        return;
      }
      const result = await verifyPaystackPayment(reference);
      if (result.status === 'paid') {
        setStatus('paid');
        setMessage('Payment confirmed. Your booster has been added to your inventory.');
        await Promise.allSettled([refreshPlayerData(), refreshWallet()]);
      } else if (result.status === 'cancelled') {
        setStatus('cancelled');
        setMessage('You cancelled checkout. No booster was activated.');
      } else if (result.status === 'failed') {
        setStatus('failed');
        setMessage('Paystack could not complete this payment. No booster was activated.');
      } else {
        setStatus('pending');
        setMessage('Paystack has not confirmed this payment yet. Your booster will only activate after confirmation.');
      }
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'We could not verify this payment. Please try again.');
    } finally {
      requestLock.current = false;
      setChecking(false);
    }
  }, [refreshPlayerData, refreshWallet]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void checkPayment();
  }, [checkPayment]);

  const Icon = status === 'paid' ? CheckCircle2
    : status === 'cancelled' ? XCircle
    : status === 'failed' || status === 'error' ? AlertTriangle
    : status === 'checking' ? LoaderCircle : Clock3;

  return (
    <main className="gold-world flex min-h-[70vh] items-center justify-center px-4 py-8">
      <section className="gold-card w-full max-w-md space-y-4 rounded-xl p-6 text-center">
        <Icon className={`mx-auto size-12 ${status === 'paid' ? 'text-primary' : status === 'checking' ? 'animate-spin text-primary' : 'text-muted-foreground'}`} />
        <h1 className="font-display text-2xl font-bold uppercase">Paystack payment</h1>
        <p role="status" aria-live="polite" className="text-sm leading-relaxed text-muted-foreground">{message}</p>
        {status === 'paid' && <p className="text-xs text-primary">Your payment has been securely verified.</p>}
        {(status === 'pending' || status === 'error') && <Button className="w-full" disabled={checking} onClick={() => void checkPayment()}>{checking ? 'Checking…' : 'Check payment again'}</Button>}
        <a href="/boosters" className="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-border px-4 text-sm font-semibold hover:bg-accent">Return to boosters</a>
      </section>
    </main>
  );
}
