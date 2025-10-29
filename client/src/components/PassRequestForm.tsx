import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const passRequestSchema = z.object({
  fullName: z.string().min(2, "ФИО должно содержать минимум 2 символа"),
  carNumber: z.string().min(1, "Гос. номер обязателен"),
  carBrand: z.string().min(1, "Марка автомобиля обязательна"),
  ownerPhone: z.string().min(10, "Введите корректный номер телефона"),
  passDate: z.string().min(1, "Дата обязательна"),
});

type PassRequestFormData = z.infer<typeof passRequestSchema>;

interface PassRequestFormProps {
  onSubmit: (data: PassRequestFormData) => void;
  userId: string;
}

export default function PassRequestForm({ onSubmit, userId }: PassRequestFormProps) {
  const form = useForm<PassRequestFormData>({
    resolver: zodResolver(passRequestSchema),
    defaultValues: {
      fullName: "",
      carNumber: "",
      carBrand: "",
      ownerPhone: "",
      passDate: "",
    },
  });

  return (
    <Card data-testid="card-pass-request-form">
      <CardHeader>
        <CardTitle>Создать новый пропуск</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ФИО владельца *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Иванов Иван Иванович"
                      {...field}
                      data-testid="input-full-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="carNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Гос. номер *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="А123БВ"
                      className="font-mono uppercase"
                      {...field}
                      data-testid="input-car-number"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="carBrand"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Марка автомобиля *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Toyota Camry"
                      {...field}
                      data-testid="input-car-brand"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="ownerPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Телефон владельца *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="+7 (999) 123-45-67"
                      {...field}
                      data-testid="input-owner-phone"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="passDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Дата пропуска *</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      {...field}
                      data-testid="input-pass-date"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" data-testid="button-submit-pass">
              Создать пропуск
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
