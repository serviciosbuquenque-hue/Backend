const HAVANA_TIMEZONE = 'America/Havana';

function havanaDateTime(now = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
        timeZone: HAVANA_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(now).map(part => [part.type, part.value]));

    return {
        date: `${parts.year}-${parts.month}-${parts.day}`,
        minutes: Number(parts.hour) * 60 + Number(parts.minute)
    };
}

function isValidDateKey(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
}

function addDaysToDateKey(value, days) {
    if (!isValidDateKey(value)) throw new TypeError('Fecha inválida.');
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + days));
    return [
        String(date.getUTCFullYear()).padStart(4, '0'),
        String(date.getUTCMonth() + 1).padStart(2, '0'),
        String(date.getUTCDate()).padStart(2, '0')
    ].join('-');
}

function textForDeliveryRules(items) {
    const values = Array.isArray(items) ? items : [];
    return values.map(item => {
        if (typeof item === 'string') return item;
        if (!item || typeof item !== 'object') return '';
        return [
            item.name,
            item.nombre,
            item.description,
            item.descripcion,
            item.category,
            item.categoria,
            ...(Array.isArray(item.deliveryRuleNames) ? item.deliveryRuleNames : [])
        ].filter(Boolean).join(' ');
    }).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function getMinimumDeliveryDate(items, now = new Date()) {
    const { date, minutes } = havanaDateTime(now);
    const products = textForDeliveryRules(items);
    let daysToAdd = 0;

    const hasCake = /\b(cake|pastel|torta|ponque|bizcocho)\b/.test(products);
    const hasRoastedPernil = /\bpernil\s+asado\b/.test(products);
    const hasRestrictedMeat = /\b(cerdo|puerco|ovejo|oveja|cordero|carnero|ovino|ovina)\b/.test(products);

    if (hasCake) daysToAdd = minutes > 18 * 60 ? 2 : 1;
    if (hasRoastedPernil) daysToAdd = Math.max(daysToAdd, 2);
    if (hasRestrictedMeat && minutes > 14 * 60) daysToAdd = Math.max(daysToAdd, 1);
    if (minutes > 16 * 60) daysToAdd = Math.max(daysToAdd, 1);

    return addDaysToDateKey(date, daysToAdd);
}

function resolveDeliveryDate(requestedDate, items, now = new Date()) {
    const minimumDate = getMinimumDeliveryDate(items, now);
    const requested = requestedDate == null ? '' : String(requestedDate).trim();

    if (requested && !isValidDateKey(requested)) {
        const error = new Error('La fecha de entrega no es válida. Usa el formato YYYY-MM-DD.');
        error.code = 'fecha_entrega_invalida';
        throw error;
    }

    if (requested && requested < minimumDate) {
        const error = new Error(`Para este pedido, la fecha de entrega más temprana es ${minimumDate}, según los productos y el horario de Cuba.`);
        error.code = 'fecha_entrega_demasiado_cercana';
        error.minimumDate = minimumDate;
        throw error;
    }

    return requested || minimumDate;
}

module.exports = {
    addDaysToDateKey,
    getMinimumDeliveryDate,
    havanaDateTime,
    isValidDateKey,
    resolveDeliveryDate
};
