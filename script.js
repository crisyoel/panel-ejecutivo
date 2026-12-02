/* Tato Car Wash · Panel ejecutivo · Solo lectura */
const SUPABASE_URL = 'https://pwjrtooufcuoiiefvqlx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB3anJ0b291ZmN1b2lpZWZ2cWx4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyODk2NzMsImV4cCI6MjEwNjg2NTY3M30.FFz5swyLXX7O5INEH_0gJTIAUHjgL6rWwDzhXjasOs0';
const sb = window.supabase.createClient(SUPABASE_URL,
SUPABASE_ANON_KEY,
{
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
}
);
let businessData = null,
channel = null,
currentUser = null;
const $ = id => document.getElementById(id);
const money = n => '$' + (Number(n) || 0).toLocaleString('en-US',
{
    minimumFractionDigits:2,
    maximumFractionDigits:2
}
);
const num = n => Math.max(0,
Number.parseFloat(n) || 0);
function escapeHTML(v){
    return String(v ?? '').replace(/[&<>"']/g,
    c=>({
        '&':'&amp;',
        '<':'&lt;',
        '>':'&gt;',
        '"':'&quot;',
        "'":'&#39;'
    }
[c]));
}
function setConnection(online,
label){
    $('connectionText').textContent=label;
    $('syncStatus').textContent=online?'Datos sincronizados':'Esperando conexión';
    $('connectionText').parentElement.classList.toggle('offline',
    !online);
}
function toast(msg){
    const t=$('toast');
    t.textContent=msg;
    t.classList.add('show');
    setTimeout(()=>t.classList.remove('show'),
    2600);
}
function parseLocalDate(value){
    if(!value)return null;
    if(value instanceof Date)return value;
    const s=String(value);
    let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if(m)return new Date(+m[3],
    +m[2]-1,
    +m[1]);
    m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if(m)return new Date(+m[1],
    +m[2]-1,
    +m[3]);
    const d=new Date(s);
    return Number.isNaN(d.getTime())?null:d;
}
function recordDate(r){
    return parseLocalDate(r.fecha)|| (Number(r.registroAt)>0?new Date(Number(r.registroAt)):parseLocalDate(r.timestamp));
}
function sameDay(a,
b){
    return a&&b&&a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
}
function getPeriodRecords(){
    const all=Array.isArray(businessData?.registros)?businessData.registros:[];
    const now=new Date();
    now.setHours(0,
    0,
    0,
    0);
    const mode=$('periodSelect').value;
    return all.filter(r=>{
        const d=recordDate(r);
        if(!d)return false;
        d.setHours(0,
        0,
        0,
        0);
        if(mode==='today')return sameDay(d,
        now);
        if(mode==='month')return d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth();
        const days=Number(mode)||7;
        const start=new Date(now);
        start.setDate(start.getDate()-(days-1));
        return d>=start&&d<=now;
    }
);
}
function serviceAmount(r){
    const base=num(r.monto),
    discount=Math.min(base,
    num(r.descuento));
    return Math.max(0,
    base-discount);
}
function transactionAmount(r){
    return serviceAmount(r)+num(r.propina);
}
function paymentParts(r){
    const fp=String(r.formaPago||r.metodoPago||'').toLowerCase();
    const total=transactionAmount(r);
    if(fp==='mixto')return {
        cash:num(r.montoEfectivoMixto),
        yappy:num(r.montoYappyMixto)
    }
;
if(fp==='yappy'||fp==='yape')return {
    cash:0,
    yappy:total
}
;
if(fp==='efectivo')return {
    cash:total,
    yappy:0
}
;
return {
    cash:0,
    yappy:0
}
;
}
function hasMotor(r){
    const arr=Array.isArray(r.serviciosArray)?r.serviciosArray:[];
    return arr.some(x=>String(x).toLowerCase()==='motor')||/\bmotor\b/i.test(r.servicio||'');
}
function dateKey(d){
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function calcularRendimientoAdminBruto(records) {
    const lista = Array.isArray(records) ? records : [];
    const sumaBrutaPorLavador = {};

    lista.forEach(r => {
        const lav = r.lavador || 'Sin Asignar';
        const montoAuto = parseFloat(r.monto) || 0;
        const propinaAuto = parseFloat(r.propina) || 0;

        if (montoAuto > 0 || propinaAuto > 0) {
            if (!sumaBrutaPorLavador[lav]) sumaBrutaPorLavador[lav] = 0;
            sumaBrutaPorLavador[lav] += montoAuto;
        }
    });

    let totalAdminBruto = 0;
    Object.keys(sumaBrutaPorLavador).forEach(lav => {
        const totalBrutoLavador = sumaBrutaPorLavador[lav];
        const lavadorGanancia = Math.ceil(totalBrutoLavador / 2);
        const gerenciaBruta = totalBrutoLavador - lavadorGanancia;
        totalAdminBruto += gerenciaBruta;
    });

    return totalAdminBruto;
}

function renderChart(records){
    const mode=$('periodSelect').value,
    now=new Date();
    now.setHours(0,
    0,
    0,
    0);
    let days=mode==='today'?1:mode==='month'?Math.max(1,
    now.getDate()):Number(mode);
    const start=new Date(now);
    start.setDate(start.getDate()-days+1);
    const points=[];
    for(let i=0;
    i<days;
    i++){
        const d=new Date(start);
        d.setDate(start.getDate()+i);
        points.push({
            date:d,
            value:0,
            dayRecords:[]
        }
    );
}
const map=new Map(points.map(p=>[dateKey(p.date),
p]));
records.forEach(r=>{
    const d=recordDate(r);
    if(!d)return;
    const p=map.get(dateKey(d));
    if(p)p.dayRecords.push(r);
}
);
points.forEach(p=>{
    p.value=calcularRendimientoAdminBruto(p.dayRecords);
}
);
const vals=points.map(p=>p.value),
max=Math.max(1,
...vals),
W=720,
H=210,
left=12,
right=12,
top=14,
bottom=28,
usableW=W-left-right,
usableH=H-top-bottom;
const coords=points.map((p,
i)=>({
    x:points.length===1?W/2:left+(i/(points.length-1))*usableW,
    y:top+usableH-(p.value/max)*usableH
}
));
const line=coords.map((p,
i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ');
const area=line+` L ${coords[coords.length-1].x} ${H-bottom} L ${coords[0].x} ${H-bottom} Z`;
$('chartLine').setAttribute('d',
line);
$('chartArea').setAttribute('d',
area);
$('chartPoints').innerHTML=coords.map((p,
i)=>`<circle cx="${p.x}" cy="${p.y}" r="${i===coords.length-1?5:2.7}" fill="#fff" stroke="#0ea5e9" stroke-width="2.5"/>`).join('');
const labelIndexes=points.length<=7?points.map((_,
i)=>i):[0,
Math.floor((points.length-1)/3),
Math.floor(2*(points.length-1)/3),
points.length-1];
$('chartLabels').innerHTML=[...new Set(labelIndexes)].map(i=>{
    const p=points[i],
    x=coords[i].x;
    return `<text x="${x}" y="${H-5}" text-anchor="middle" fill="#9aabbd" font-size="10" font-family="Plus Jakarta Sans">${p.date.toLocaleDateString('es-PA',{day:'2-digit',month:'short'})}</text>`
}
).join('');
const total=vals.reduce((a,
b)=>a+b,
0);
$('chartTotal').textContent=money(total);
$('chartCaption').textContent=mode==='today'?'Total de hoy':mode==='month'?'Acumulado del mes':`Total de ${days} días`;
}


function renderActivity(records){
    const sorted=[...records].sort((a,b)=>
        (Number(b.horaCobroAt)||Number(b.registroAt)||0)-
        (Number(a.horaCobroAt)||Number(a.registroAt)||0)
    );

    const totalAtendidos=records.reduce(
        (n,r)=>n+(hasMotor(r)?2:1),0
    );

    $('activityCount').textContent=
        `${totalAtendidos} ${totalAtendidos===1?'registro':'registros'}`;

    if(!sorted.length){
        $('activityList').innerHTML=
            '<div class="empty-state">Todavía no hay movimientos en este período.</div>';
        return;
    }

    const rows=sorted.flatMap(r=>{
        const paid=r.estadoPago==='PAGADO';
        const plate=r.placa||r.auto||'Sin placa';
        const time=r.horaCobro||r.timestamp||r.hora||'—';
        const washer=r.lavador||'Sin lavador';
        const vehicle=r.tipoVehiculo||'Vehículo';
        const motor=hasMotor(r);

        const total=paid?serviceAmount(r):transactionAmount(r);
        const motorPrice=motor?Math.min(10,total):0;
        const vehiclePrice=Math.max(0,total-motorPrice);

        const status=paid?'Cobrado':'Pendiente';
        const valueClass=paid?'':'pending';

        const vehicleRow=`
            <div class="activity-item">
                <div class="activity-avatar">✓</div>
                <div class="activity-info">
                    <b>${escapeHTML(plate)} · ${escapeHTML(vehicle)}</b>
                    <small>${escapeHTML(washer)} · ${escapeHTML(time)} · ${status}</small>
                    <span class="activity-kind">Lavado de vehículo</span>
                </div>
                <div class="activity-value ${valueClass}">
                    ${money(vehiclePrice)}
                </div>
            </div>
        `;

        const motorRow=motor?`
            <div class="activity-item activity-motor-row">
                <div class="activity-avatar motor-avatar">⚙</div>
                <div class="activity-info">
                    <b>${escapeHTML(plate)} · ${escapeHTML(vehicle)}</b>
                    <small>${escapeHTML(washer)} · ${escapeHTML(time)} · ${status}</small>
                    <span class="activity-kind motor-kind">Servicio de motor</span>
                </div>
                <div class="activity-value ${valueClass}">
                    ${money(motorPrice)}
                </div>
            </div>
        `:'';

        return [vehicleRow,motorRow].filter(Boolean);
    });

    $('activityList').innerHTML=rows.join('');
}

function render(){
    if(!businessData)return;
    const all=Array.isArray(businessData.registros)?businessData.registros:[];
    const records=getPeriodRecords();
    const paid=records.filter(r=>r.estadoPago==='PAGADO');
    const pending=records.filter(r=>r.estadoPago==='PENDIENTE');
    const cars=records.reduce((n,
    r)=>n+(hasMotor(r)?2:1),
    0);
    const cash=paid.reduce((n,
    r)=>n+paymentParts(r).cash,
    0);
    const yappy=paid.reduce((n,
    r)=>n+paymentParts(r).yappy,
    0);
    const collected=paid.reduce((n,
    r)=>n+serviceAmount(r),
    0);
    const pendingAmount=pending.reduce((n,
    r)=>n+transactionAmount(r),
    0);
    const onTrack=all.filter(r=>r.estadoPago==='PENDIENTE'&&/^[1-6]$/.test(String(r.pista||'').trim())).length;
    $('carsTotal').textContent=cars;
    $('carsHint').textContent=`${records.reduce((n,r)=>n+(hasMotor(r)?2:1),0)} registros`;
    $('carsOnTrack').textContent=onTrack;
    $('carsPending').textContent=money(pendingAmount);
    $('pendingAmount').textContent=`${pending.length} autos pendientes`;
    $('moneyCollected').textContent=money(collected);
    $('cashTotal').textContent=money(cash);
    $('yappyTotal').textContent=money(yappy);
    $('paymentTotal').textContent=money(cash+yappy);
    renderChart(records);
    renderActivity(records);
    const base=num(businessData.cajaBase);
    const extras=(businessData.ingresosExtras||[]).reduce((n,
    x)=>n+num(x.monto),
    0);
    const expenses=(businessData.gastos||[]).reduce((n,
    x)=>n+num(x.monto),
    0);
    const payouts=Object.values(calculatePaidByWasher()).reduce((n,
    x)=>n+x,
    0);
    const tips=all.filter(r=>r.estadoPago==='PAGADO').reduce((n,
    r)=>n+num(r.propina),
    0);
    const net=base+cash+extras-expenses-payouts-tips;
    $('cashBase').textContent=money(base);
    $('cashIn').textContent=money(cash);
    $('extraIn').textContent=money(extras);
    $('cashOut').textContent='−'+money(expenses+payouts+tips);
    $('cashBalance').textContent=money(net);
    $('cashStatus').textContent=businessData.cajaCerrada?'Caja cerrada':'En operación';
    $('cashStatus').classList.toggle('closed',
    !!businessData.cajaCerrada);
    $('updatedAt').textContent='Actualizado '+new Date().toLocaleTimeString('es-PA',
    {
        hour:'2-digit',
        minute:'2-digit'
    }
);
      if (typeof actualizarBannerDescuentosEjecutivo === 'function') {
        actualizarBannerDescuentosEjecutivo();
    }
    if (typeof refrescarModalPendientesSiAbierto === 'function') {
        refrescarModalPendientesSiAbierto();
    }
}
function calculatePaidByWasher(){
    const result={
    }
;
(businessData?.pagosLavadores||[]).forEach(p=>{
    const name=p.lavador||'';
    if(name)result[name]=(result[name]||0)+num(p.monto);
}
);
return result;
}
async function loadSnapshot(){
    if(!currentUser)return;
    setConnection(false,
    'Actualizando');
    const {
        data,
        error
    }
=await sb.from('app_data').select('data,updated_at').eq('user_id',
currentUser.id).maybeSingle();
if(error){
    console.error(error);
    setConnection(false,
    'Sin acceso');
    toast('No se pudieron leer los datos. Revisa el acceso de Supabase.');
    return;
}
if(!data?.data){
    businessData=null;
    toast('No se encontró información en app_data para esta cuenta.');
    return;
}
businessData=data.data;
render();
setConnection(true,
'En vivo');
$('syncStatus').textContent='Nube actualizada '+(data.updated_at?new Date(data.updated_at).toLocaleTimeString('es-PA',
{
    hour:'2-digit',
    minute:'2-digit'
}
):'');
}
function subscribeRealtime(){
    if(channel)sb.removeChannel(channel);
    channel=sb.channel('tato-dashboard-'+currentUser.id).on('postgres_changes',
    {
        event:'*',
        schema:'public',
        table:'app_data',
        filter:'user_id=eq.'+currentUser.id
    }
,
payload=>{
    if(payload.new?.data){
        businessData=payload.new.data;
        render();
        $('updatedAt').textContent='Actualizado en vivo · '+new Date().toLocaleTimeString('es-PA',
        {
            hour:'2-digit',
            minute:'2-digit'
        }
    );
    setConnection(true,
    'En vivo');
}
}
).subscribe(status=>{
    if(status==='SUBSCRIBED'){
        setConnection(true,
        'En vivo');
        loadSnapshot();
    }
else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){
    setConnection(false,
    'Reconectando');
}
}
);
}
async function enterApp(user){
    currentUser=user;
    $('loginScreen').classList.add('hidden');
    $('app').classList.remove('hidden');
    await loadSnapshot();
    subscribeRealtime();
}
$('loginForm').addEventListener('submit',
async e=>{
    e.preventDefault();
    const btn=$('loginButton');
    btn.disabled=true;
    btn.textContent='Verificando acceso…';
    $('loginError').textContent='';
    const {
        data,
        error
    }
=await sb.auth.signInWithPassword({
    email:$('email').value.trim(),
    password:$('password').value
}
);
btn.disabled=false;
btn.innerHTML='Entrar al panel <span>→</span>';
if(error){
    $('loginError').textContent='No se pudo iniciar sesión. Verifica el correo, la contraseña y los permisos.';
    return;
}
await enterApp(data.user);
}
);
$('periodSelect').addEventListener('change',
render);
$('refreshBtn').addEventListener('click',
loadSnapshot);
$('logoutBtn').addEventListener('click',
async()=>{
    if(channel){
        await sb.removeChannel(channel);
        channel=null;
    }
await sb.auth.signOut();
businessData=null;
currentUser=null;
$('app').classList.add('hidden');
$('loginScreen').classList.remove('hidden');
$('password').value='';
}
);
sb.auth.getSession().then(({
    data,
    error
}
)=>{
    if(error){
        console.error(error);
        return;
    }
if(data.session?.user)enterApp(data.session.user);
}
);
if('serviceWorker' in navigator)window.addEventListener('load',
()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Service worker:',
err)));
/* ==================================================
   BANNER Y DETALLE DE DESCUENTOS / MOVIMIENTOS (EJECUTIVO)
   ================================================== */
let execDiscountTickerId = null;

function obtenerMovimientosDescuentoHoy() {
    const data = businessData || (typeof appData !== 'undefined' ? appData : {}) || {};
    const hoy = new Date();
    const hoyTexto = hoy.toLocaleDateString();

    const esHoy = (item) => {
        if (!item) return false;
        const d = typeof recordDate === 'function'
            ? recordDate(item)
            : (typeof parseLocalDate === 'function' ? parseLocalDate(item.fecha) : null);
        if (d && typeof sameDay === 'function') return sameDay(d, hoy);
        return !item.fecha || String(item.fecha).trim() === hoyTexto;
    };

    const registros = Array.isArray(data.registros) ? data.registros : [];

    const descuentosClientes = registros
        .filter(r => {
            if (!esHoy(r)) return false;
            const desc = parseFloat(r.descuento ?? r.montoDescuento ?? r.discount ?? 0) || 0;
            return desc > 0;
        })
        .map(r => {
            const monto = Math.max(0, parseFloat(r.monto ?? r.precio ?? 0) || 0);
            const descBruto = Math.max(0, parseFloat(r.descuento ?? r.montoDescuento ?? r.discount ?? 0) || 0);
            const montoFinal = monto > 0 ? Math.min(monto, descBruto) : descBruto;
            return {
                tipo: 'Descuento',
                titulo: r.clienteNombre || r.clienteName || r.propietario || r.auto || r.placa || 'Cliente',
                detalle: [r.auto || r.placa || '', r.servicio || r.tipoLavado || 'Lavado', r.horaCobro || r.timestamp || r.hora || '']
                    .filter(Boolean)
                    .join(' · '),
                monto: montoFinal
            };
        });

    const gastosHoy = (Array.isArray(data.gastos) ? data.gastos : []).filter(esHoy);

    const salidasAdmin = gastosHoy
        .filter(g => String(g.tipoMovimiento || 'GENERAL').toUpperCase() === 'ADMIN')
        .map(g => ({
            tipo: 'Administración',
            titulo: g.concepto || 'Salida de administración',
            detalle: ['Salida admin', g.timestamp || g.hora || ''].filter(Boolean).join(' · '),
            monto: Math.max(0, parseFloat(g.monto) || 0)
        }));

    const prestamosLavadores = gastosHoy
        .filter(g => String(g.tipoMovimiento || '').toUpperCase() === 'LAVADOR')
        .map(g => {
    const conceptoLimpio = String(g.concepto || '')
                .replace(/^(adelanto|pr[eé]stamo)\s*[:\-–·]?\s*/i, '')
                .trim();

    const etiquetaAbajo = conceptoLimpio || 'Préstamo';

    return {
                tipo: '',
                titulo: g.lavador ? `Adelanto a ${g.lavador}` : `Adelanto · ${etiquetaAbajo}`,
                detalle: [etiquetaAbajo, g.timestamp || g.hora || ''].filter(Boolean).join(' · '),
                monto: Math.max(0, parseFloat(g.monto) || 0)
            };
        });

    const otrosMovimientos = gastosHoy
        .filter(g => {
            const tm = String(g.tipoMovimiento || 'GENERAL').toUpperCase();
            return tm !== 'ADMIN' && tm !== 'LAVADOR';
        })
        .map(g => ({
            tipo: 'Movimiento / gasto',
            titulo: g.concepto || 'Movimiento de caja',
            detalle: [g.categoria || g.tipo || 'Salida', g.timestamp || g.hora || ''].filter(Boolean).join(' · '),
            monto: Math.max(0, parseFloat(g.monto) || 0)
        }));

    const inventarioMovimientos = (data.movimientosInventario || data.inventarioMovimientos || [])
        .filter(esHoy)
        .map(m => ({
            tipo: 'Inventario',
            titulo: m.item || m.nombre || m.concepto || 'Pago / movimiento de inventario',
            detalle: [m.detalle || '', m.timestamp || m.hora || ''].filter(Boolean).join(' · '),
            monto: Math.max(0, parseFloat(m.monto || m.total || m.costo) || 0)
        }));

    const principales = [...descuentosClientes, ...salidasAdmin];
    const secundarios = [...prestamosLavadores, ...otrosMovimientos, ...inventarioMovimientos];
    const todos = [...principales, ...secundarios];

    // Solo suma los descuentos y salidas principales (no los préstamos a lavadores)
    const total = principales.reduce((acc, item) => acc + item.monto, 0);

    return { principales, secundarios, todos, total };
}

function actualizarBannerDescuentosEjecutivo() {
    const textEl = document.getElementById('execDiscountBannerText');
    const totalEl = document.getElementById('execDiscountBannerTotal');
    if (!textEl || !totalEl) return;

    const { principales, total } = obtenerMovimientosDescuentoHoy();
    totalEl.textContent = `$${total.toFixed(2)}`;

    if (!principales.length) {
        textEl.textContent = 'Hoy no hay descuento';
        textEl.classList.add('is-empty');
        textEl.dataset.index = '0';
        return;
    }

    textEl.classList.remove('is-empty');
    const idx = Number(textEl.dataset.index || 0) % principales.length;
    const actual = principales[idx];
    textEl.dataset.index = String((idx + 1) % principales.length);

    textEl.classList.remove('exec-discount-fade');
    void textEl.offsetWidth;
    textEl.classList.add('exec-discount-fade');
    textEl.textContent = `${actual.titulo}  $${actual.monto.toFixed(2)}`;
}

function abrirModalDescuentosEjecutivo() {
    const hoy = new Date().toLocaleDateString();
    const { principales, secundarios, total } = obtenerMovimientosDescuentoHoy();

    let modal = document.getElementById('execDiscountModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'execDiscountModal';
        modal.className = 'exec-modal-backdrop';
        modal.innerHTML = `
            <div class="exec-modal-card" role="dialog" aria-modal="true" aria-labelledby="execDiscountModalTitle">
                <div class="exec-modal-head">
                    <div>
                        <h3 id="execDiscountModalTitle">🏷️ Descuentos y movimientos</h3>
                        <small id="execDiscountModalDate"></small>
                    </div>
                    <button type="button" class="exec-modal-close" id="execDiscountModalClose" aria-label="Cerrar">&times;</button>
                </div>
                <div class="exec-modal-summary">
                    <span>Total acumulado hoy</span>
                    <strong id="execDiscountModalTotal">$0.00</strong>
                </div>
                <div class="exec-modal-body" id="execDiscountModalBody"></div>
            </div>`;
        document.body.appendChild(modal);

        document.getElementById('execDiscountModalClose')?.addEventListener('click', () => {
            modal.classList.remove('open');
        });
        modal.addEventListener('click', ev => {
            if (ev.target === modal) modal.classList.remove('open');
        });
    }

    modal.querySelector('#execDiscountModalDate').textContent = `Fecha: ${hoy}`;
    modal.querySelector('#execDiscountModalTotal').textContent = `$${Number(total || 0).toFixed(2)}`;

        const renderFila = item => {
        const textoOriginal = `${item.tipo || ''} ${item.titulo || ''}`;
        const esPrestamo = /pr[eé]stamo|adelanto|lavador/i.test(textoOriginal);
        const claseTipo = esPrestamo ? 'is-prestamo' : 'is-descuento';

        const tituloLimpio = String(item.titulo || '').replace(/^pr[eé]stamo\b/i, 'Adelanto');
        const tipoLimpio = String(item.tipo || '').replace(/pr[eé]stamo\s*\/?\s*/i, '');
        const detalle = [tipoLimpio, item.detalle].filter(Boolean).join(' · ');

        return `
            <div class="exec-discount-row ${claseTipo}">
                <div>
                    <b>${escapeHTML(tituloLimpio)}</b>
                    <small>${escapeHTML(detalle)}</small>
                </div>
                <strong>-$${Number(item.monto || 0).toFixed(2)}</strong>
            </div>`;
    };

    let html = '';
    if (principales.length) {
        html += `<div class="exec-modal-section-title">Descuentos y salidas de administración</div>`;
        html += principales.map(renderFila).join('');
    }
        if (secundarios.length) {
        html += `<div class="exec-modal-section-title">Adelantos, inventario y otros movimientos</div>`;
        html += secundarios.map(renderFila).join('');
    }
    if (!html) {
        html = `<div class="exec-discount-empty">Hoy no hay descuento ni movimientos registrados.</div>`;
    }

    modal.querySelector('#execDiscountModalBody').innerHTML = html;
    modal.classList.add('open');
}


function iniciarBannerDescuentosEjecutivo() {
    actualizarBannerDescuentosEjecutivo();
    if (execDiscountTickerId) clearInterval(execDiscountTickerId);
    execDiscountTickerId = setInterval(actualizarBannerDescuentosEjecutivo, 3500);

    const banner = document.getElementById('execDiscountBanner');
    if (banner && !banner.dataset.bound) {
        banner.dataset.bound = '1';
        banner.addEventListener('click', abrirModalDescuentosEjecutivo);
        banner.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                abrirModalDescuentosEjecutivo();
            }
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarBannerDescuentosEjecutivo, { once: true });
} else {
    iniciarBannerDescuentosEjecutivo();
}

/* ==================================================
   VEHÍCULOS PENDIENTES Y GENERADOR DE TICKET DIGITAL
   ================================================== */
let pendingModalAllMode = false;
let activeTicketRecord = null;
let activeTicketCode = '';

function getPendingVehicles(allTime = false) {
    const all = Array.isArray(businessData?.registros) ? businessData.registros : [];
    const baseList = allTime ? all : getPeriodRecords();
    return baseList
        .filter(r => r.estadoPago === 'PENDIENTE')
        .sort((a, b) => (Number(b.registroAt) || 0) - (Number(a.registroAt) || 0));
}

function getPlateValue(r, idx = 0) {
    const rawPlate = String(r.placa || '').trim().toUpperCase();
    if (rawPlate) return rawPlate;
    const rawAuto = String(r.auto || '').trim().toUpperCase();
    if (rawAuto) return rawAuto;
    return `TICKET-${String(idx + 1).padStart(2, '0')}`;
}

function formatBrandAndModel(r) {
    const plateClean = String(r.placa || r.auto || '').trim().toUpperCase();

    const marca = String(r.marca || r.brand || r.marcaAuto || '').trim();
    const modelo = String(r.modelo || r.model || r.modeloAuto || '').trim();
    const combined = [marca, modelo].filter(Boolean).join(' ');
    if (combined && combined.toUpperCase() !== plateClean) return combined;

    const customName = String(
        r.marcaModelo ||
        r.vehiculoMarcaModelo ||
        r.vehiculoDetalle ||
        r.detalleVehiculo ||
        r.nombreVehiculo ||
        r.vehiculoNombre ||
        ''
    ).trim();
    if (customName && customName.toUpperCase() !== plateClean) return customName;

    const tipo = String(r.tipoVehiculo || r.vehiculo || r.tipo || '').trim();
    if (tipo && tipo.toUpperCase() !== plateClean) return tipo;

    return 'Vehículo';
}

function formatPendingListSubtitleTag(r, plate) {
    const brandModel = formatBrandAndModel(r);
    const tipo = String(r.tipoVehiculo || r.vehiculo || '').trim();
    const plateClean = String(plate || '').trim().toUpperCase();

    if (brandModel && brandModel.toUpperCase() !== plateClean && brandModel !== 'Vehículo') {
        return brandModel;
    }
    if (tipo && tipo.toUpperCase() !== plateClean) {
        return tipo;
    }
    return '';
}

function formatServiceList(r) {
    if (Array.isArray(r.serviciosArray) && r.serviciosArray.length) {
        return r.serviciosArray.map(s => String(s).trim()).filter(Boolean).join(' + ');
    }
    return String(r.servicio || r.tipoLavado || 'Lavado general').trim();
}

function formatDayAndDate(r) {
    const d = recordDate(r);
    if (!d) return r.fecha || 'Hoy';
    const dayName = d.toLocaleDateString('es-PA', { weekday: 'long' });
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const capDay = dayName.charAt(0).toUpperCase() + dayName.slice(1);
    return `${capDay}, ${day}/${month}/${year}`;
}

function formatServiceHour(r) {
    return r.hora || r.horaEntrada || r.timestamp || '—';
}

function buildTicketNumber(r, idx = 0) {
    return getPlateValue(r, idx);
}

function buildTicketPayload(r, ticketCode = 'SIN-PLACA') {
    const ticketNumber = getPlateValue(r) || String(ticketCode || 'SIN-PLACA').trim().toUpperCase();
    const vehicleModel = formatBrandAndModel(r);
    const client = r.clienteNombre || r.clienteName || r.propietario || '';
    const service = formatServiceList(r);
    const washer = r.lavador || 'Sin asignar';
    const dayDate = formatDayAndDate(r);
    const hour = formatServiceHour(r);
    const regularPrice = num(r.monto ?? r.precio);
    const rawDiscount = num(r.descuento ?? r.montoDescuento ?? r.discount);
    const discount = Math.min(regularPrice, rawDiscount);
    const tip = num(r.propina);
    const total = Math.max(0, regularPrice - discount) + tip;

    return {
        ticketCode: ticketNumber,
        vehicleModel,
        client,
        service,
        washer,
        dayDate,
        hour,
        regularPrice,
        discount,
        tip,
        total
    };
}

function formatTicketWhatsAppText(payload) {
    const lines = [
        `🧾 *TATO CAR WASH · TICKET PENDIENTE*`,
        `Ticket: *#${payload.ticketCode}*`,
        `──────────────────────`,
        `🚗 *Vehículo:* ${payload.vehicleModel}`,
        ...(payload.client ? [`👤 *Cliente:* ${payload.client}`] : []),
        `🧼 *Servicio:* ${payload.service}`,
        `👷 *Lavador:* ${payload.washer}`,
        `📅 *Día / Fecha:* ${payload.dayDate}`,
        `🕒 *Hora:* ${payload.hour}`,
        `──────────────────────`,
        `Precio regular: ${money(payload.regularPrice)}`,
        ...(payload.discount > 0 ? [`Descuento: -${money(payload.discount)}`] : []),
        ...(payload.tip > 0 ? [`Propina: ${money(payload.tip)}`] : []),
        `💰 *TOTAL PENDIENTE: ${money(payload.total)}*`,
        `Estado: *PENDIENTE DE COBRO*`
    ];
    return lines.join('\n');
}

function renderTicketCanvas(payload) {
    const scale = 2;
    const width = 440;
    const hasClient = Boolean(payload.client);
    const hasDiscount = payload.discount > 0;
    const hasTip = payload.tip > 0;
    const height = 576 + (hasClient ? 28 : 0) + (hasDiscount ? 28 : 0) + (hasTip ? 28 : 0);

    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    ctx.fillStyle = '#f4f8fd';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(18, 18, width - 36, height - 36, 22);
    ctx.fill();

    ctx.fillStyle = '#102d50';
    ctx.beginPath();
    ctx.roundRect(18, 18, width - 36, 112, [22, 22, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#55c6e9';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('COMPROBANTE DIGITAL · VEHÍCULO PENDIENTE', 38, 50);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Tato Car Wash', 38, 78);

    ctx.fillStyle = '#cbdcf0';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Ticket #${payload.ticketCode}  ·  PENDIENTE DE COBRO`, 38, 103);

    let y = 162;
    const drawRow = (label, value, highlightColor = '#172b4d', isBoldVal = true) => {
        ctx.fillStyle = '#7b8fa8';
        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(label, 38, y);

        ctx.fillStyle = highlightColor;
        ctx.font = `${isBoldVal ? '700' : '600'} 13px "Plus Jakarta Sans", sans-serif`;
        const valStr = String(value);
        const maxW = 225;
        let clipped = valStr;
        while (ctx.measureText(clipped).width > maxW && clipped.length > 3) {
            clipped = clipped.slice(0, -1);
        }
        if (clipped !== valStr) clipped += '…';
        ctx.fillText(clipped, width - 38 - ctx.measureText(clipped).width, y);
        y += 28;
    };

    drawRow('Vehículo', payload.vehicleModel);
    if (hasClient) drawRow('Cliente', payload.client);
    drawRow('Servicio', payload.service, '#168bd2');
    drawRow('Lavador', payload.washer);
    drawRow('Día y fecha', payload.dayDate, '#34516f', false);
    drawRow('Hora', payload.hour, '#34516f', false);

    y += 4;
    ctx.strokeStyle = '#e5edf6';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(38, y);
    ctx.lineTo(width - 38, y);
    ctx.stroke();
    ctx.setLineDash([]);
    y += 26;

    drawRow('Precio regular', money(payload.regularPrice), '#34516f');
    if (hasDiscount) drawRow('Descuento', `-${money(payload.discount)}`, '#d32f2f');
    if (hasTip) drawRow('Propina', money(payload.tip), '#15966d');

    y += 4;
    ctx.fillStyle = '#fff6ea';
    ctx.beginPath();
    ctx.roundRect(38, y - 14, width - 76, 54, 14);
    ctx.fill();

    ctx.fillStyle = '#9a5b13';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TOTAL PENDIENTE', 52, y + 18);

    ctx.fillStyle = '#d97706';
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    const totalStr = money(payload.total);
    ctx.fillText(totalStr, width - 52 - ctx.measureText(totalStr).width, y + 20);

    y += 66;
    ctx.fillStyle = '#9aa8b8';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Generado desde Panel Ejecutivo · Tato Car Wash', 38, y);

    return canvas;
}

async function descargarTicketImagen() {
    if (!activeTicketRecord) return;
    const payload = buildTicketPayload(activeTicketRecord, activeTicketCode);
    const canvas = renderTicketCanvas(payload);
    const link = document.createElement('a');
    link.download = `Ticket-${payload.ticketCode.replace(/[^a-zA-Z0-9_-]/g, '')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    toast('Ticket descargado como imagen PNG');
}

async function compartirTicketWhatsApp() {
    if (!activeTicketRecord) return;
    const payload = buildTicketPayload(activeTicketRecord, activeTicketCode);
    const text = formatTicketWhatsAppText(payload);

    try {
        const canvas = renderTicketCanvas(payload);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (blob && navigator.canShare) {
            const file = new File([blob], `Ticket-${payload.ticketCode}.png`, { type: 'image/png' });
            if (navigator.canShare({ files: [file] }) && typeof navigator.share === 'function') {
                await navigator.share({
                    title: `Ticket #${payload.ticketCode} · Tato Car Wash`,
                    text,
                    files: [file]
                });
                return;
            }
        }
    } catch (err) {
        if (err && err.name === 'AbortError') return;
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
}

function copiarTextoTicket() {
    if (!activeTicketRecord) return;
    const payload = buildTicketPayload(activeTicketRecord, activeTicketCode);
    const text = formatTicketWhatsAppText(payload);
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => toast('Resumen del ticket copiado')).catch(() => {});
    }
}

function abrirModalTicket(record, ticketCode) {
    activeTicketRecord = record;
    activeTicketCode = ticketCode;
    const p = buildTicketPayload(record, ticketCode);

    let modal = document.getElementById('execTicketModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'execTicketModal';
        modal.className = 'exec-modal-backdrop';
        modal.innerHTML = `
            <div class="exec-modal-card ticket-modal-card" role="dialog" aria-modal="true" aria-labelledby="execTicketTitle">
                <div class="exec-modal-head">
                    <div>
                        <h3 id="execTicketTitle">🧾 Ticket de vehículo pendiente</h3>
                        <small id="execTicketSub"></small>
                    </div>
                    <button type="button" class="exec-modal-close" id="execTicketClose" aria-label="Cerrar">&times;</button>
                </div>
                <div class="exec-modal-body" id="execTicketBody"></div>
                <div class="ticket-actions-bar">
                    <button type="button" class="ticket-btn secondary" id="ticketDownloadBtn">⬇️ Imagen PNG</button>
                    <button type="button" class="ticket-btn secondary" id="ticketCopyBtn">📋 Copiar</button>
                    <button type="button" class="ticket-btn primary" id="ticketWhatsappBtn">📲 WhatsApp</button>
                </div>
            </div>`;
        document.body.appendChild(modal);

        document.getElementById('execTicketClose')?.addEventListener('click', () => {
            modal.classList.remove('open');
        });
        modal.addEventListener('click', ev => {
            if (ev.target === modal) modal.classList.remove('open');
        });
        document.getElementById('ticketDownloadBtn')?.addEventListener('click', descargarTicketImagen);
        document.getElementById('ticketWhatsappBtn')?.addEventListener('click', compartirTicketWhatsApp);
        document.getElementById('ticketCopyBtn')?.addEventListener('click', copiarTextoTicket);
    }

    modal.querySelector('#execTicketSub').textContent = `Comprobante #${p.ticketCode} · Tato Car Wash`;
    modal.querySelector('#execTicketBody').innerHTML = `
        <div class="digital-ticket">
            <div class="ticket-top">
                <div>
                    <span class="ticket-kicker">TATO CAR WASH</span>
                    <h4>Ticket #${escapeHTML(p.ticketCode)}</h4>
                </div>
                <span class="ticket-badge-pending">PENDIENTE</span>
            </div>
            <div class="ticket-rows">
                <div class="ticket-line"><span>Vehículo</span><b>${escapeHTML(p.vehicleModel)}</b></div>
                ${p.client ? `<div class="ticket-line"><span>Cliente</span><b>${escapeHTML(p.client)}</b></div>` : ''}
                <div class="ticket-line"><span>Servicio</span><b class="ticket-service-val">${escapeHTML(p.service)}</b></div>
                <div class="ticket-line"><span>Lavador</span><b>${escapeHTML(p.washer)}</b></div>
                <div class="ticket-line"><span>Día y fecha</span><span>${escapeHTML(p.dayDate)}</span></div>
                <div class="ticket-line"><span>Hora</span><span>${escapeHTML(p.hour)}</span></div>
            </div>
            <div class="ticket-dashed"></div>
            <div class="ticket-rows">
                <div class="ticket-line"><span>Precio regular</span><b>${money(p.regularPrice)}</b></div>
                ${p.discount > 0 ? `<div class="ticket-line discount"><span>Descuento</span><b>-${money(p.discount)}</b></div>` : ''}
                ${p.tip > 0 ? `<div class="ticket-line"><span>Propina</span><b>${money(p.tip)}</b></div>` : ''}
            </div>
            <div class="ticket-total-box">
                <span>TOTAL PENDIENTE</span>
                <strong>${money(p.total)}</strong>
            </div>
            <p class="ticket-hint">Puedes enviarlo por WhatsApp, descargar la imagen o tomar captura de pantalla.</p>
        </div>
    `;

    modal.classList.add('open');
}

function renderPendingModalList() {
    const modal = document.getElementById('execPendingModal');
    if (!modal || !modal.classList.contains('open')) return;

    const list = getPendingVehicles(pendingModalAllMode);
    const totalPending = list.reduce((acc, r) => acc + transactionAmount(r), 0);

    modal.querySelector('#execPendingModalCount').textContent =
        `${list.length} ${list.length === 1 ? 'vehículo pendiente' : 'vehículos pendientes'} · ${pendingModalAllMode ? 'Todos los registros' : 'Período actual'}`;
    modal.querySelector('#execPendingModalTotal').textContent = money(totalPending);

    const toggleBtn = modal.querySelector('#execPendingScopeBtn');
    if (toggleBtn) {
        toggleBtn.textContent = pendingModalAllMode ? 'Ver período actual' : 'Ver todos';
    }

    const body = modal.querySelector('#execPendingModalBody');
    if (!list.length) {
        body.innerHTML = `<div class="exec-discount-empty">No hay vehículos pendientes de cobro en esta vista.</div>`;
        return;
    }

    body.innerHTML = list.map((r, idx) => {
        const code = buildTicketNumber(r, idx);
        const extraTag = formatPendingListSubtitleTag(r, code);
        const service = formatServiceList(r);
        const washer = r.lavador || 'Sin lavador';
        const hour = formatServiceHour(r);
        const amount = transactionAmount(r);
        const disc = Math.min(num(r.monto ?? r.precio), num(r.descuento ?? r.montoDescuento ?? r.discount));

        return `
            <div class="pending-vehicle-item">
                <div class="pending-vehicle-info">
                    <div class="pending-vehicle-title">
                        <b>#${escapeHTML(code)}</b>
                        ${extraTag ? `<span>${escapeHTML(extraTag)}</span>` : ''}
                        ${disc > 0 ? `<span class="pending-disc-chip">Desc. -${money(disc)}</span>` : ''}
                    </div>
                    <small>${escapeHTML(service)} · ${escapeHTML(washer)} · ${escapeHTML(hour)}</small>
                </div>
                <div class="pending-vehicle-right">
                    <strong>${money(amount)}</strong>
                    <button type="button" class="gen-ticket-btn" data-pending-idx="${idx}">Generar ticket</button>
                </div>
            </div>
        `;
    }).join('');

    body.querySelectorAll('.gen-ticket-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.pendingIdx);
            const rec = list[idx];
            if (rec) {
                abrirModalTicket(rec, buildTicketNumber(rec, idx));
            }
        });
    });
}

function refrescarModalPendientesSiAbierto() {
    renderPendingModalList();
}

function abrirModalPendientes() {
    let modal = document.getElementById('execPendingModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'execPendingModal';
        modal.className = 'exec-modal-backdrop';
        modal.innerHTML = `
            <div class="exec-modal-card pending-modal-card" role="dialog" aria-modal="true" aria-labelledby="execPendingModalTitle">
                <div class="exec-modal-head">
                    <div>
                        <h3 id="execPendingModalTitle">⏳ Vehículos pendientes</h3>
                        <small id="execPendingModalCount"></small>
                    </div>
                    <div class="pending-head-actions">
                        <button type="button" class="pending-scope-btn" id="execPendingScopeBtn">Ver todos</button>
                        <button type="button" class="exec-modal-close" id="execPendingModalClose" aria-label="Cerrar">&times;</button>
                    </div>
                </div>
                <div class="exec-modal-summary pending-summary">
                    <span>Saldo total por cobrar</span>
                    <strong id="execPendingModalTotal">$0.00</strong>
                </div>
                <div class="exec-modal-body" id="execPendingModalBody"></div>
            </div>`;
        document.body.appendChild(modal);

        document.getElementById('execPendingModalClose')?.addEventListener('click', () => {
            modal.classList.remove('open');
        });
        document.getElementById('execPendingScopeBtn')?.addEventListener('click', () => {
            pendingModalAllMode = !pendingModalAllMode;
            renderPendingModalList();
        });
        modal.addEventListener('click', ev => {
            if (ev.target === modal) modal.classList.remove('open');
        });
    }

    pendingModalAllMode = false;
    modal.classList.add('open');
    renderPendingModalList();
}

function iniciarPendientesYTickets() {
    const card = document.getElementById('pendingStatCard');
    if (card && !card.dataset.bound) {
        card.dataset.bound = '1';
        card.addEventListener('click', abrirModalPendientes);
        card.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                abrirModalPendientes();
            }
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarPendientesYTickets, { once: true });
} else {
    iniciarPendientesYTickets();
}