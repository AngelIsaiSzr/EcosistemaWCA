import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'wouter';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { InsertLiveCourseRegistration, Course } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CalendarDays, Clock3, MapPin, Monitor, Phone, Ticket } from 'lucide-react';
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { liveProgramRegistrationsKey } from "@/lib/program-registration";
import {
  ChoiceCard,
  FormField,
  FormSection,
  applicationInputClass,
} from "@/components/forms/application-form-ui";

const liveRegistrationFormSchema = z.object({
  firstName: z.string().min(1, { message: 'El nombre es requerido.' }),
  lastName: z.string().min(1, { message: 'Los apellidos son requeridos.' }),
  email: z.string().email({ message: 'Por favor, ingresa un correo electrónico válido.' }),
  phoneNumber: z.string().min(10, { message: 'El número de teléfono es requerido y debe tener al menos 10 dígitos.' }).max(15, { message: 'El número de teléfono no debe exceder los 15 dígitos.' }),
  age: z.coerce.number()
    .min(1, { message: 'La edad debe ser mayor a 0.' })
    .max(100, { message: 'La edad no puede ser mayor a 100.' }),
  preferredModality: z.enum(['Presencial', 'Virtual'], { message: 'Por favor, selecciona una modalidad.' }),
  hasLaptop: z.boolean({ message: 'Debes indicar si cuentas con una computadora portátil.' }),
  guardianFirstName: z.string().optional(),
  guardianLastName: z.string().optional(),
  guardianPhoneNumber: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.age < 18) {
    if (!data.guardianFirstName || data.guardianFirstName.trim() === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El nombre del tutor es requerido para menores de edad.',
        path: ['guardianFirstName'],
      });
    }
    if (!data.guardianLastName || data.guardianLastName.trim() === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Los apellidos del tutor son requeridos para menores de edad.',
        path: ['guardianLastName'],
      });
    }
    if (!data.guardianPhoneNumber || data.guardianPhoneNumber.trim() === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El número de teléfono del tutor es requerido para menores de edad.',
        path: ['guardianPhoneNumber'],
      });
    }
  }
});

type LiveRegistrationFormInput = z.input<typeof liveRegistrationFormSchema>;
type LiveRegistrationFormValues = z.output<typeof liveRegistrationFormSchema>;

interface LiveProgramRegistrationFormProps {
  program: Course;
  onSuccessRegistration: () => void;
}

export function LiveProgramRegistrationForm({ program, onSuccessRegistration }: LiveProgramRegistrationFormProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();

  const form = useForm<LiveRegistrationFormInput, unknown, LiveRegistrationFormValues>({
    resolver: zodResolver(liveRegistrationFormSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      age: undefined,
      preferredModality: 'Virtual',
      hasLaptop: undefined,
      guardianFirstName: '',
      guardianLastName: '',
      guardianPhoneNumber: '',
    },
  });

  const { register, handleSubmit, watch, formState: { errors }, reset, setValue } = form;
  const age = watch('age');
  const isMinor = typeof age === 'number' && age >= 1 && age < 18;
  const preferredModality = watch('preferredModality');
  const hasLaptop = watch('hasLaptop');

  const registerMutation = useMutation({
    mutationFn: async (data: LiveRegistrationFormValues) => {
      const needsGuardian = data.age < 18;
      const payload: InsertLiveCourseRegistration = {
        courseId: program.id,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phoneNumber: data.phoneNumber,
        age: data.age,
        preferredModality: data.preferredModality,
        hasLaptop: data.hasLaptop,
        guardianFirstName: needsGuardian ? data.guardianFirstName : undefined,
        guardianLastName: needsGuardian ? data.guardianLastName : undefined,
        guardianPhoneNumber: needsGuardian ? data.guardianPhoneNumber : undefined,
      };

      const response = await fetch('/api/live-course-registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al registrarse en el programa.');
      }
      return response.json();
    },
    onSuccess: () => {
      reset();
      onSuccessRegistration();
      queryClient.invalidateQueries({ queryKey: liveProgramRegistrationsKey(user?.id, program.id) });
    },
    onError: (error) => {
      toast({
        title: 'No se pudo completar el registro',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const liveDetails = program.liveDetails as {
    liveDuration?: string;
    schedule?: string;
    modality?: string;
    address?: string;
    contact?: string;
  } | null;
  const shortDescription = program.shortDescription.trim();
  const description = program.description.trim();

  return (
    <div className="container mx-auto grid gap-8 px-4 py-24 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
      <aside className={`flex min-w-0 flex-col overflow-hidden rounded-3xl border border-black/10 bg-primary-800 dark:border-white/10 ${isMinor ? "lg:self-start" : ""}`}>
        <div className="relative h-52 shrink-0">
          <img src={program.image} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-800 via-primary-800/20 to-transparent" />
        </div>
        <div className="flex flex-1 flex-col p-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent-blue">WCA | Learn</p>
          <h1 className="mb-3 font-heading text-3xl font-bold">{program.title}</h1>
          <div className="space-y-3 text-sm leading-relaxed text-muted">
            {shortDescription && <p className="italic">{shortDescription}</p>}
            {description && description !== shortDescription && (
              <p className="whitespace-pre-line text-justify">{description}</p>
            )}
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm [overflow-wrap:anywhere] lg:grid-cols-1">
            {liveDetails?.liveDuration && (
              <div className="flex items-start gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-accent-blue" />
                <div>
                  <dt className="text-muted">Duración</dt>
                  <dd className="font-medium">{liveDetails.liveDuration}</dd>
                </div>
              </div>
            )}
            {liveDetails?.schedule && (
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-accent-blue" />
                <div>
                  <dt className="text-muted">Horario</dt>
                  <dd className="font-medium">{liveDetails.schedule}</dd>
                </div>
              </div>
            )}
            {liveDetails?.modality && (
              <div className="flex items-start gap-3">
                <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-accent-blue" />
                <div>
                  <dt className="text-muted">Modalidad</dt>
                  <dd className="font-medium">{liveDetails.modality}</dd>
                </div>
              </div>
            )}
            {liveDetails?.address && (
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-blue" />
                <div>
                  <dt className="text-muted">Sede</dt>
                  <dd className="font-medium">{liveDetails.address}</dd>
                </div>
              </div>
            )}
            {liveDetails?.contact && (
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-accent-blue" />
                <div>
                  <dt className="text-muted">Contacto</dt>
                  <dd className="font-medium">{liveDetails.contact}</dd>
                </div>
              </div>
            )}
            <div className="flex items-start gap-3">
              <dt className="shrink-0">
                <Ticket aria-hidden="true" className="mt-0.5 h-4 w-4 text-accent-blue" />
                <span className="sr-only">Disponibilidad</span>
              </dt>
              <dd className="font-medium">Cupo limitado</dd>
            </div>
          </dl>
          <Link href={`/programs/${program.slug}`} className="mt-auto inline-flex items-center gap-2 self-start pt-6 text-sm font-medium text-[hsl(var(--accent-blue-dark))] hover:underline dark:text-[hsl(var(--accent-blue))]">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Volver al programa
          </Link>
        </div>
      </aside>

      <form
        onSubmit={handleSubmit((data) => registerMutation.mutate(data))}
        className="min-w-0 space-y-8 rounded-3xl border border-black/10 bg-primary-800 p-6 md:p-8 dark:border-white/10"
      >
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent-blue">Registro</p>
          <h2 className="font-heading text-2xl font-bold">Solicitud de lugar</h2>
          <p className="mt-2 text-sm text-muted">Completa tus datos para reservar tu espacio en este programa en vivo.</p>
        </div>

        <FormSection step="1" title="Datos del participante">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Nombres" error={errors.firstName?.message}>
              <input className={applicationInputClass} {...register('firstName')} />
            </FormField>
            <FormField label="Apellidos" error={errors.lastName?.message}>
              <input className={applicationInputClass} {...register('lastName')} />
            </FormField>
            <FormField label="Correo electrónico" error={errors.email?.message}>
              <input type="email" className={applicationInputClass} {...register('email')} />
            </FormField>
            <FormField label="Teléfono" error={errors.phoneNumber?.message}>
              <input type="tel" className={applicationInputClass} {...register('phoneNumber')} />
            </FormField>
            <FormField label="Edad" error={errors.age?.message}>
              <input type="number" min={1} max={100} className={applicationInputClass} {...register('age', { valueAsNumber: true })} />
            </FormField>
          </div>
        </FormSection>

        {isMinor && (
          <FormSection step="2" title="Datos del tutor" description="Como eres menor de edad, necesitamos los datos de tu madre, padre o tutor.">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Nombres del tutor" error={errors.guardianFirstName?.message}>
                <input className={applicationInputClass} {...register('guardianFirstName')} />
              </FormField>
              <FormField label="Apellidos del tutor" error={errors.guardianLastName?.message}>
                <input className={applicationInputClass} {...register('guardianLastName')} />
              </FormField>
              <FormField label="Teléfono del tutor" error={errors.guardianPhoneNumber?.message}>
                <input type="tel" className={applicationInputClass} {...register('guardianPhoneNumber')} />
              </FormField>
            </div>
          </FormSection>
        )}

        <FormSection step={isMinor ? "3" : "2"} title="Preferencias de asistencia">
          <div>
            <p className="mb-3 text-sm font-medium">Modalidad preferida</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <ChoiceCard
                selected={preferredModality === 'Presencial'}
                title="Presencial"
                description="Asistir en sede"
                onSelect={() => setValue('preferredModality', 'Presencial', { shouldValidate: true })}
              />
              <ChoiceCard
                selected={preferredModality === 'Virtual'}
                title="Virtual"
                description="Conectarte en línea"
                onSelect={() => setValue('preferredModality', 'Virtual', { shouldValidate: true })}
              />
            </div>
            {errors.preferredModality && <p className="mt-2 text-xs text-red-500">{errors.preferredModality.message}</p>}
          </div>

          <div>
            <p className="mb-3 text-sm font-medium">¿Cuentas con laptop?</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <ChoiceCard
                selected={hasLaptop === true}
                title="Sí"
                description="Puedo llevar mi equipo"
                onSelect={() => setValue('hasLaptop', true, { shouldValidate: true })}
              />
              <ChoiceCard
                selected={hasLaptop === false}
                title="No"
                description="Necesito apoyo con equipo"
                onSelect={() => setValue('hasLaptop', false, { shouldValidate: true })}
              />
            </div>
            {errors.hasLaptop && <p className="mt-2 text-xs text-red-500">{errors.hasLaptop.message}</p>}
          </div>
        </FormSection>

        <Button type="submit" className="h-12 w-full bg-accent-blue text-white hover:bg-accent-blue hover:opacity-90" disabled={registerMutation.isPending}>
          {registerMutation.isPending ? 'Enviando solicitud...' : 'Enviar registro'}
        </Button>
      </form>
    </div>
  );
}
