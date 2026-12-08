# Forms and validation

| If you need… | Use | Not |
| ------------ | --- | --- |
| Submit form with field validation | **RHF** + **`zodResolver(schema)`** or **`zodFormResolver(schema)`** + **`useForm<z.infer<typeof schema>>`** | Resolver casts; **`z.coerce.*`** on registered fields |
| Resolver fails **`tsc:ci`** on pinned types | [`zodFormResolver`](../../src/lib/validation/zodFormResolver.ts) | **`as Resolver<...>`** on **`resolver`** |
| Checkbox in submit form | **`z.boolean()`** + **`defaultValues`** + **`register`** | **`z.coerce.boolean()`** |
| Schema with different input/output | Split form schema vs route **`parseRequestBody`** schema | Coerce on client form fields |
| Toggle/select that POSTs on change (public link, theme) | Controlled component state, no RHF | Full **`handleSubmit`** form |
| Route body validation | Zod + **`parseRequestBody`** in handler | Duplicate rules only on client |

Details: [conventions.md → RHF + Zod](../conventions.md#react-hook-form--zod-typing-non-negotiable), [api-and-auth.md](api-and-auth.md).