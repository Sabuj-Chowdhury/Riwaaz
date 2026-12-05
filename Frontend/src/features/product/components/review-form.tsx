"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ReviewInput } from "../reviews-api";

const reviewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]),
  rating: z
    .number()
    .int("Choose a whole number of stars.")
    .min(1, "Choose a rating.")
    .max(5, "Choose a rating."),
  comment: z
    .string()
    .trim()
    .min(5, "Comment must be at least 5 characters.")
    .max(1000, "Comment must be 1000 characters or fewer."),
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

const fieldErrorClass = "mt-1.5 text-sm text-body";

export function ReviewForm({
  onSubmitReview,
}: {
  onSubmitReview: (review: ReviewInput) => Promise<unknown>;
}) {
  const id = useId();
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      name: "",
      email: "",
      rating: 5,
      comment: "",
    },
  });

  const onSubmit = async (values: ReviewFormValues) => {
    try {
      await onSubmitReview({
        name: values.name,
        email: values.email || undefined,
        rating: values.rating,
        comment: values.comment,
      });

      toast.success("Your review is live. Thank you!");
      reset({ name: "", email: "", rating: 5, comment: "" });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Your review could not be published. Try again.",
      );
    }
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      aria-labelledby={`${id}-heading`}
      className="mt-10 border border-line bg-cream p-4 sm:p-6"
    >
      <h3 id={`${id}-heading`} className="font-heading text-xl font-normal">
        Write a review
      </h3>
      <p className="mt-1 text-sm leading-6 text-body">
        Reviews are published instantly. Your email stays private.
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${id}-name`}>Name</Label>
          <Input
            id={`${id}-name`}
            autoComplete="name"
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${id}-name-error` : undefined}
            className="mt-2 h-11 text-base aria-invalid:border-ink aria-invalid:ring-ring/20 sm:h-11 sm:text-base"
            {...register("name")}
          />
          {errors.name ? (
            <p id={`${id}-name-error`} role="alert" className={fieldErrorClass}>
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor={`${id}-email`}>
            Email <span className="font-normal text-body">(optional)</span>
          </Label>
          <Input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${id}-email-error` : undefined}
            className="mt-2 h-11 text-base aria-invalid:border-ink aria-invalid:ring-ring/20 sm:h-11 sm:text-base"
            {...register("email")}
          />
          {errors.email ? (
            <p id={`${id}-email-error`} role="alert" className={fieldErrorClass}>
              {errors.email.message}
            </p>
          ) : null}
        </div>
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-medium">Rating</legend>
        <Controller
          control={control}
          name="rating"
          render={({ field, fieldState }) => (
            <>
              <div
                className="mt-2 flex items-center gap-1"
                aria-describedby={
                  fieldState.error ? `${id}-rating-error` : undefined
                }
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <label
                    key={value}
                    className="relative flex size-11 cursor-pointer items-center justify-center rounded-sm focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
                  >
                    <input
                      type="radio"
                      name={field.name}
                      value={value}
                      checked={field.value === value}
                      onChange={() => field.onChange(value)}
                      onBlur={field.onBlur}
                      ref={value === 1 ? field.ref : undefined}
                      aria-describedby={
                        fieldState.error ? `${id}-rating-error` : undefined
                      }
                      className="sr-only"
                    />
                    <Star
                      aria-hidden
                      strokeWidth={1.5}
                      className={cn(
                        "size-6",
                        value <= field.value
                          ? "fill-ink text-ink"
                          : "fill-none text-body/70",
                      )}
                    />
                    <span className="sr-only">
                      {value} {value === 1 ? "star" : "stars"}
                    </span>
                  </label>
                ))}
              </div>
              {fieldState.error ? (
                <p
                  id={`${id}-rating-error`}
                  role="alert"
                  className={fieldErrorClass}
                >
                  {fieldState.error.message}
                </p>
              ) : null}
            </>
          )}
        />
      </fieldset>

      <div className="mt-5">
        <Label htmlFor={`${id}-comment`}>Comment</Label>
        <Textarea
          id={`${id}-comment`}
          rows={5}
          aria-required="true"
          aria-invalid={Boolean(errors.comment)}
          aria-describedby={errors.comment ? `${id}-comment-error` : undefined}
          className="mt-2 min-h-28 text-base aria-invalid:border-ink aria-invalid:ring-ring/20"
          {...register("comment")}
        />
        {errors.comment ? (
          <p id={`${id}-comment-error`} role="alert" className={fieldErrorClass}>
            {errors.comment.message}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-6 inline-flex h-12 w-full items-center justify-center bg-ink px-6 text-base font-medium text-white transition-colors hover:bg-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-faint sm:w-auto"
      >
        {isSubmitting ? "Publishing…" : "Publish review"}
      </button>
    </form>
  );
}
