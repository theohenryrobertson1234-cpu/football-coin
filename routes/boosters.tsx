import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { Clock3, RefreshCw, ShieldCheck, Zap } from 'lucide-react';
import { PageTitle } from '@/components/game/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGame } from '@/game/state';
import { initializePaystackPayment, openInvoice, pick, pickNumber, purchaseBooster, type Row } from '@/game/backend';
import { BOOSTER_PRICING, BOOSTER_RANKS, BOOSTER_SUBLEVELS } from '@/game/config';
import { boosterItemId, boosterStatus, countdown, matchesBoosterTier, verifiedBoosterBenefits } from '@/game/presentation';
export const Route = createFileRoute('/boosters')({head:()=>({meta:[
  {title:'Boosters — Football Coin'},{name:'description',content:'Football Coin booster tiers, verified benefits and player inventory.'},
  {property:'og:title',content:'Boosters — Football Coin'},{property:'og:description',content:'Explore six booster tiers and your active boosters.'},
  {property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'},
]}),component:Boosters});
const naira = (value:number) => `₦${value.toLocaleString('en-NG')}`;
function Boosters() {
  const {playerData,authenticated,authLoading,playerDataLoading,playerDataErrors,refreshPlayerData,refreshWallet} = useGame();
  const catalogFailed = playerDataErrors.includes('booster_catalog');
  const [busy,setBusy]=useState<string|null>(null);
  const checkoutLock=useRef(false);
  const [notice,setNotice]=useState('');
  const [paystackEmail,setPaystackEmail]=useState('');
  const [now,setNow]=useState(0);
  const [selection,setSelection]=useState<Record<string,string>>({});
  useEffect(()=>{setNow(Date.now());const timer=window.setInterval(()=>setNow(Date.now()),30000);return()=>window.clearInterval(timer);},[]);
  useEffect(()=>{const saved=pick(playerData.profile,'email');if(!paystackEmail && typeof saved==='string')setPaystackEmail(saved);},[playerData.profile,paystackEmail]);
  const buy = async (item:Row) => {
    const id=boosterItemId(item); if(!id || !authenticated || checkoutLock.current) return;
    checkoutLock.current=true;
    setBusy(id);setNotice('');
    try {
      const checkout=await purchaseBooster(id);
      const url=checkout.checkoutUrl ?? checkout.invoice_url;
      if(!url || !/^https:\/\//.test(url)) {
        setNotice('We could not get a secure checkout link. No payment was started. Please try again.');
        return;
      }
      const status=await openInvoice(url);
      setNotice(status==='paid' ? 'Payment submitted. Your booster will appear once the purchase is complete.' : status==='cancelled' ? 'Payment cancelled. No booster was activated.' : 'Checkout opened. Complete your payment to receive your booster.');
      await Promise.all([refreshPlayerData(),refreshWallet()]);
    } catch(error) {
      setNotice(error instanceof Error ? error.message : 'Could not open booster checkout. Please try again.');
    }
    finally {checkoutLock.current=false;setBusy(null);}
  };
  const buyWithPaystack = async (item:Row) => {
    const id=boosterItemId(item);
    const email=paystackEmail.trim();
    if(!id || !authenticated || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || checkoutLock.current) return;
    checkoutLock.current=true;
    setBusy(id);setNotice('');
    try {
      const checkout=await initializePaystackPayment(id,email);
      const destination=new URL(checkout.authorization_url);
      const host=destination.hostname.toLowerCase();
      if(destination.protocol!=='https:' || !(host==='paystack.com' || host.endsWith('.paystack.com'))) {
        throw new Error('Paystack returned an invalid checkout address.');
      }
      window.location.assign(destination.toString());
    } catch(error) {
      setNotice(error instanceof Error ? error.message : 'Could not start Paystack checkout. Please try again.');
      checkoutLock.current=false;
      setBusy(null);
    }
  };
  const owned=[...playerData.activeBoosters,...playerData.inventory.filter(row=>!playerData.activeBoosters.some(active=>pick(active,'inventory_id')===row['id']))];
  return <div className="gold-world space-y-5">
    <PageTitle title="Boosters" subtitle="Power Lab · your club, your next tier" />
    <div className="flex items-center justify-between gap-3 border-b border-border pb-3"><p className="text-xs text-muted-foreground">Naira prices · pay securely with Telegram Stars or Paystack</p><Button variant="ghost" size="icon" aria-label="Refresh booster inventory" disabled={!authenticated || playerDataLoading} onClick={()=>void refreshPlayerData()}><RefreshCw className={playerDataLoading?'animate-spin':''}/></Button></div>
    {!authenticated && <p role="status" className="text-xs text-primary">{authLoading?'Loading your player account…':'Open Football Coin in Telegram to load your boosters and buy.'}</p>}
    {notice && <p role="status" className="surface rounded-lg p-3 text-xs leading-relaxed">{notice}</p>}
    <div className="surface space-y-2 rounded-lg p-3">
      <label htmlFor="paystack-email" className="text-xs font-semibold">Email for Paystack receipt</label>
      <Input id="paystack-email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={paystackEmail} onChange={event=>setPaystackEmail(event.target.value)} />
      <p className="text-[10px] leading-relaxed text-muted-foreground">Paystack requires an email address for checkout. This is used for the payment receipt.</p>
    </div>
    <section data-tour="boosters-tier" aria-label="Booster tiers" className="grid grid-cols-1 gap-3">
      {BOOSTER_PRICING.map((tier,index)=>{
        const rank=BOOSTER_RANKS.find(row=>row.id===tier.rankId);if(!rank)return null;
        const items=playerData.boosterCatalog.filter(row=>matchesBoosterTier(row,rank.id,rank.name));
        const item=items.find(row=>boosterItemId(row)===selection[rank.id]) ?? items[0];
        const id=boosterItemId(item);
        const benefits=item?verifiedBoosterBenefits(item,playerData.boosterBenefits):[];
        const itemPrice=item?pickNumber(item,'price_ngn'):undefined;
        const starsPrice=item?pickNumber(item,'price_stars'):undefined;
        const priceReady=Number.isFinite(itemPrice)&&Number(itemPrice)>0&&Number.isFinite(starsPrice)&&Number(starsPrice)>0;
        const paystackReady=Number.isFinite(itemPrice)&&Number(itemPrice)>0;
        return <article key={rank.id} className="gold-card rounded-lg p-4">
          <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="gold-icon flex size-10 items-center justify-center rounded-lg font-display text-xl font-bold">{String(index+1).padStart(2,'0')}</span><h2 className="font-display text-2xl font-bold uppercase">{rank.name}</h2></div><div className="text-right"><p className="font-display text-2xl font-bold text-gold">{item?(priceReady?naira(Number(itemPrice)):'Price unavailable'):authLoading||playerDataLoading?'Loading…':!authenticated?'Open in Telegram':catalogFailed?'Try again':'Unavailable'}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{priceReady?`${Number(starsPrice).toLocaleString('en-NG')} Telegram Stars` :''}</p></div></div>
          {items.length>1 && <div className="mt-3 flex flex-wrap gap-2">{items.map((entry,i)=>{const entryId=boosterItemId(entry);if(!entryId)return null;return <Button key={entryId} variant={entryId===id?'default':'outline'} size="sm" aria-pressed={entryId===id} onClick={()=>setSelection(current=>({...current,[rank.id]:entryId}))}>{String(pick(entry,'display_name','name') ?? `Level ${BOOSTER_SUBLEVELS[i] ?? i+1}`)}</Button>;})}</div>}
          {benefits.length>0?<dl data-tour="boosters-benefits" className="mt-3 grid grid-cols-2 gap-2 text-xs">{benefits.map(benefit=><div key={benefit.label}><dt className="text-muted-foreground">{benefit.label}</dt><dd className="mt-0.5 font-bold text-primary">{benefit.value.toLocaleString('en-NG')}</dd></div>)}</dl>:<p className="mt-3 text-xs text-muted-foreground">{authLoading||playerDataLoading?'Loading benefits…':!authenticated?'Open the game in Telegram to view your booster benefits.':catalogFailed?'We could not load the booster details. Use refresh to try again.':'Booster benefits are being updated.'}</p>}
          <div data-tour="boosters-buy" className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button className="gold-button min-h-11 w-full" disabled={!authenticated || !id || !priceReady || busy!==null || playerDataLoading} onClick={()=>item && void buy(item)}><Zap/>{busy===id && id?'Opening checkout…':id?'Pay with Telegram Stars':!authenticated?'Sign in to continue':catalogFailed?'Retry loading':'Unavailable'}</Button>
            <Button variant="outline" className="min-h-11 w-full border-primary/50" disabled={!authenticated || !id || !paystackReady || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(paystackEmail.trim()) || busy!==null || playerDataLoading} onClick={()=>item && void buyWithPaystack(item)}>{busy===id?'Opening Paystack…':'Pay with Paystack'}</Button>
          </div>
        </article>;
      })}
    </section>
    <section data-tour="boosters-owned" className="space-y-3 border-t border-border pt-4"><h2 className="font-display text-xl font-bold uppercase">Your boosters</h2>
      {playerDataLoading?<p role="status" className="text-xs text-muted-foreground">Loading inventory…</p>:owned.length===0?<p className="text-xs text-muted-foreground">{authenticated?"You don't have any boosters yet.":'Open Football Coin in Telegram to see your boosters.'}</p>:owned.map((row,i)=>{const status=boosterStatus(row,now);return <article key={String(row['id']??i)} className="gold-card rounded-lg p-3"><div className="flex items-start justify-between gap-2"><p className="text-sm font-bold">{String(pick(row,'name','display_name','rank','booster_id')??'Booster')}</p><span className="text-[11px] text-primary">{status.label}</span></div>{Number.isFinite(status.expiresAt)&&<p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="size-3"/>{status.label==='Expired'?'Expired':'Expires'} {new Date(status.expiresAt).toLocaleString('en-NG')}{status.label==='Active'?` · ${countdown(status.expiresAt,now)} left`:''}</p>}</article>;})}
    </section>
    <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground"><ShieldCheck className="size-4 shrink-0 text-primary"/>Booster purchases can be made with Telegram Stars or Paystack and do not spend your FC.</p>
  </div>;
}
