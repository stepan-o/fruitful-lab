import {
    buildEspacioGourmetWhatsAppMessage,
    buildEspacioGourmetWhatsAppUrl,
    createOrderFolio,
    formatMxCurrency,
    getEspacioGourmetOrderTotal,
    getNextDeliveryDateOptions,
    isAllowedDeliveryDate,
    isAllowedDeliveryWindow,
} from "@/lib/orders/espacioGourmet";

describe("Espacio Gourmet order helpers", () => {
    const baseSaturday = new Date("2026-08-08T15:00:00.000Z");

    it("calculates kilo totals", () => {
        expect(getEspacioGourmetOrderTotal(1)).toBe(350);
        expect(getEspacioGourmetOrderTotal(3)).toBe(1050);
        expect(formatMxCurrency(1050)).toBe("$1,050 MXN");
    });

    it("offers delivery dates from tomorrow and skips Mondays", () => {
        const options = getNextDeliveryDateOptions(baseSaturday, 4);

        expect(options.map((option) => option.value)).toEqual([
            "2026-08-09",
            "2026-08-11",
            "2026-08-12",
            "2026-08-13",
        ]);
        expect(isAllowedDeliveryDate("2026-08-09", baseSaturday)).toBe(true);
        expect(isAllowedDeliveryDate("2026-08-10", baseSaturday)).toBe(false);
        expect(isAllowedDeliveryDate("2026-08-08", baseSaturday)).toBe(false);
    });

    it("only allows the published delivery windows", () => {
        expect(isAllowedDeliveryWindow("")).toBe(false);
        expect(isAllowedDeliveryWindow("08:00-10:00")).toBe(false);
        expect(isAllowedDeliveryWindow("09:00-11:00")).toBe(true);
        expect(isAllowedDeliveryWindow("17:00-19:00")).toBe(true);
    });

    it("creates folios in the unambiguous Crockford base32 shape", () => {
        for (let index = 0; index < 50; index += 1) {
            expect(createOrderFolio()).toMatch(/^EG-[0-9A-HJ-KM-NP-TV-Z]{6}$/);
        }
    });

    it("labels card payment with the terminal note", () => {
        const message = buildEspacioGourmetWhatsAppMessage({
            customerName: "Ana Perez",
            quantityKilos: 1,
            deliveryDate: "Martes 11 de agosto",
            deliveryWindow: "09:00-11:00",
            address: "Av. Tulum 123, Cancun",
            paymentMethod: "Tarjeta",
            folio: "EG-4K7M2Q",
        });

        expect(message).toContain("Pago: Tarjeta con terminal en la entrega");
    });

    it("builds a clear WhatsApp order message and URL", () => {
        const order = {
            customerName: "Ana Perez",
            quantityKilos: 2,
            deliveryDate: "Martes 11 de agosto",
            deliveryWindow: "11:00-13:00",
            address: "Av. Tulum 123, Cancun",
            paymentMethod: "Transferencia" as const,
            deliveryDetails: "Casa blanca, llamar al llegar",
            folio: "EG-4K7M2Q",
        };

        const message = buildEspacioGourmetWhatsAppMessage(order);
        const url = buildEspacioGourmetWhatsAppUrl(order);

        expect(message).toContain("Hola, quiero hacer un pedido de cochinita pibil.");
        expect(message).toContain("Cantidad: 2 kilos");
        expect(message).toContain("Total: $700 MXN");
        expect(message).toContain("Incluye: Cebollita preparada y salsa de chile habanero");
        expect(message).toContain("Entrega: Martes 11 de agosto, ventana 11:00 a 1:00 pm");
        expect(message).toContain("Pago: Transferencia");
        expect(message).toContain("Detalles para el repartidor: Casa blanca, llamar al llegar");
        expect(message).toContain("Folio: EG-4K7M2Q");
        expect(url).toContain("https://wa.me/529832531713?text=");
        expect(decodeURIComponent(url)).toContain("Direccion: Av. Tulum 123, Cancun");
    });
});
