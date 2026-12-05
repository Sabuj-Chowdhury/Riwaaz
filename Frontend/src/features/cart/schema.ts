import { z } from "zod";

const phoneCharacters = /^[+\d][\d\s()-]*$/;

export const deliverySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(80, "Please keep your name under 80 characters."),
  phone: z
    .string()
    .trim()
    .min(1, "Please enter your phone number.")
    .regex(phoneCharacters, "Enter a valid phone number.")
    .refine((value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }, "Enter a valid phone number."),
  address: z
    .string()
    .trim()
    .min(10, "Please enter your full delivery address.")
    .max(300, "Please keep your address under 300 characters."),
  note: z
    .string()
    .trim()
    .max(300, "Please keep your note under 300 characters.")
    .optional(),
});

export type DeliveryFormValues = z.infer<typeof deliverySchema>;

export const emptyDeliveryValues: DeliveryFormValues = {
  name: "",
  phone: "",
  address: "",
  note: "",
};

export const DELIVERY_FIELD_ORDER: (keyof DeliveryFormValues)[] = [
  "name",
  "phone",
  "address",
  "note",
];
