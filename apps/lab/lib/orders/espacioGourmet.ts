export type EspacioGourmetPaymentMethod = "Efectivo" | "Transferencia" | "Tarjeta";

export type EspacioGourmetOrderDetails = {
    customerName: string;
    quantityKilos: number;
    deliveryDate: string;
    deliveryWindow: string;
    address: string;
    paymentMethod: EspacioGourmetPaymentMethod;
    deliveryDetails?: string;
    folio: string;
};

export type DeliveryDateOption = {
    value: string;
    label: string;
};

export const ESPACIO_GOURMET_ORDER = {
    brandName: "Espacio Gourmet",
    productName: "Cochinita pibil",
    presentation: "Bote de 1 kilo",
    unitPrice: 350,
    currency: "MXN",
    whatsappNumber: "529832531713",
    included: "Cebollita preparada y salsa de chile habanero",
    delivery: "Entrega incluida en todo Cancun",
    anticipation: "Pedidos con un dia de anticipacion",
    deliveryDays: "Martes a domingo",
} as const;

export type DeliveryWindowOption = {
    value: string;
    label: string;
};

export const ESPACIO_GOURMET_DELIVERY_WINDOWS: DeliveryWindowOption[] = [
    { value: "09:00-11:00", label: "9:00 a 11:00 am" },
    { value: "11:00-13:00", label: "11:00 a 1:00 pm" },
    { value: "13:00-15:00", label: "1:00 a 3:00 pm" },
    { value: "15:00-17:00", label: "3:00 a 5:00 pm" },
    { value: "17:00-19:00", label: "5:00 a 7:00 pm" },
];

const DELIVERY_TIME_ZONE = "America/Cancun";
const MONDAY = 1;

function cleanLine(value: string): string {
    return value.trim().replace(/\s+/g, " ");
}

function pluralizeKilos(quantity: number): string {
    return `${quantity} kilo${quantity === 1 ? "" : "s"}`;
}

export function formatMxCurrency(amount: number): string {
    return `$${amount.toLocaleString("es-MX")} MXN`;
}

export function getPaymentLabel(method: EspacioGourmetPaymentMethod): string {
    return method === "Tarjeta" ? "Tarjeta con terminal en la entrega" : method;
}

const FOLIO_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function createOrderFolio(): string {
    const bytes = new Uint8Array(6);

    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
        crypto.getRandomValues(bytes);
    } else {
        for (let index = 0; index < bytes.length; index += 1) {
            bytes[index] = Math.floor(Math.random() * 256);
        }
    }

    let code = "";
    for (const byte of bytes) {
        code += FOLIO_ALPHABET[byte % FOLIO_ALPHABET.length];
    }

    return `EG-${code}`;
}

export function getEspacioGourmetOrderTotal(quantityKilos: number): number {
    return quantityKilos * ESPACIO_GOURMET_ORDER.unitPrice;
}

function getCancunIsoDate(date: Date): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: DELIVERY_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);

    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;

    if (!year || !month || !day) {
        throw new Error("Could not build Cancun date");
    }

    return `${year}-${month}-${day}`;
}

function addDaysToIsoDate(isoDate: string, days: number): string {
    const [year, month, day] = isoDate.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));

    return date.toISOString().slice(0, 10);
}

function getIsoWeekday(isoDate: string): number {
    const [year, month, day] = isoDate.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
}

function formatDeliveryDateLabel(isoDate: string): string {
    const [year, month, day] = isoDate.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    const label = new Intl.DateTimeFormat("es-MX", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "UTC",
    }).format(date);

    return label.charAt(0).toUpperCase() + label.slice(1);
}

export function getNextDeliveryDateOptions(baseDate = new Date(), limit = 12): DeliveryDateOption[] {
    const todayIso = getCancunIsoDate(baseDate);
    const options: DeliveryDateOption[] = [];
    let offset = 1;

    while (options.length < limit && offset <= 28) {
        const candidate = addDaysToIsoDate(todayIso, offset);

        if (getIsoWeekday(candidate) !== MONDAY) {
            options.push({
                value: candidate,
                label: formatDeliveryDateLabel(candidate),
            });
        }

        offset += 1;
    }

    return options;
}

export function isAllowedDeliveryDate(isoDate: string, baseDate = new Date()): boolean {
    if (!isoDate) {
        return false;
    }

    const todayIso = getCancunIsoDate(baseDate);

    return isoDate > todayIso && getIsoWeekday(isoDate) !== MONDAY;
}

export function isAllowedDeliveryWindow(windowValue: string): boolean {
    return ESPACIO_GOURMET_DELIVERY_WINDOWS.some((option) => option.value === windowValue);
}

export function getDeliveryWindowLabel(windowValue: string): string {
    return ESPACIO_GOURMET_DELIVERY_WINDOWS.find((option) => option.value === windowValue)?.label ?? windowValue;
}

export function buildEspacioGourmetWhatsAppMessage(order: EspacioGourmetOrderDetails): string {
    const quantity = Math.max(1, Math.trunc(order.quantityKilos));
    const total = getEspacioGourmetOrderTotal(quantity);
    const details = order.deliveryDetails ? cleanLine(order.deliveryDetails) : "";

    return [
        "Hola, quiero hacer un pedido de cochinita pibil.",
        "",
        `Nombre: ${cleanLine(order.customerName)}`,
        `Producto: ${ESPACIO_GOURMET_ORDER.presentation} de ${ESPACIO_GOURMET_ORDER.productName}`,
        `Cantidad: ${pluralizeKilos(quantity)}`,
        `Total: ${formatMxCurrency(total)}`,
        `Incluye: ${ESPACIO_GOURMET_ORDER.included}`,
        `Entrega: ${order.deliveryDate}, ventana ${getDeliveryWindowLabel(order.deliveryWindow)}`,
        `Direccion: ${cleanLine(order.address)}`,
        details ? `Detalles para el repartidor: ${details}` : "",
        `Pago: ${getPaymentLabel(order.paymentMethod)}`,
        "",
        "Entiendo que los pedidos se hacen con un dia de anticipacion.",
        "Entrega incluida en todo Cancun.",
        `Folio: ${order.folio}`,
    ]
        .filter(Boolean)
        .join("\n");
}

export function buildEspacioGourmetWhatsAppUrl(order: EspacioGourmetOrderDetails): string {
    const message = buildEspacioGourmetWhatsAppMessage(order);

    return `https://wa.me/${ESPACIO_GOURMET_ORDER.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildEspacioGourmetDoubtWhatsAppUrl(): string {
    const message = "Hola, tengo una duda sobre el pedido de cochinita pibil de Espacio Gourmet.";

    return `https://wa.me/${ESPACIO_GOURMET_ORDER.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
