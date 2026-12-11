"use client";

import * as React from "react";
import * as RPNInput from "react-phone-number-input";
import { isValidPhoneNumber } from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import { CheckIcon, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface PhoneInputProps {
  value: string;
  onChange: (fullPhone: string) => void;
  id?: string;
  placeholder?: string;
  defaultCountry?: RPNInput.Country;
  className?: string;
}

const InputComponent = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<"input">
>(({ className, ...props }, ref) => (
  <Input
    ref={ref}
    className={cn(
      "h-10 rounded-s-none rounded-e-xl border-slate-200 bg-white",
      className
    )}
    {...props}
  />
));
InputComponent.displayName = "PhoneInputField";

function FlagComponent({ country, countryName }: RPNInput.FlagProps) {
  const Flag = flags[country];
  return (
    <span className="flex h-4 w-6 shrink-0 overflow-hidden rounded-[3px] bg-slate-100 [&_svg]:size-full">
      {Flag && <Flag title={countryName} />}
    </span>
  );
}

type CountryEntry = { label: string; value: RPNInput.Country | undefined };

function CountrySelect({
  disabled,
  value: selectedCountry,
  options: countryList,
  onChange,
}: {
  disabled?: boolean;
  value: RPNInput.Country;
  options: CountryEntry[];
  onChange: (country: RPNInput.Country) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className="flex h-10 gap-1.5 rounded-s-xl rounded-e-none border-r-0 border-slate-200 bg-white px-3 focus:z-10"
        >
          <FlagComponent
            country={selectedCountry}
            countryName={selectedCountry}
          />
          <ChevronsUpDown className="-mr-1 h-3.5 w-3.5 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[290px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar país..." />
          <CommandList>
            <ScrollArea className="h-64">
              <CommandEmpty>No se encontró el país.</CommandEmpty>
              <CommandGroup>
                {countryList.map(({ value, label }) =>
                  value ? (
                    <CommandItem
                      key={value}
                      value={`${label} +${RPNInput.getCountryCallingCode(value)}`}
                      onSelect={() => {
                        onChange(value);
                        setOpen(false);
                      }}
                      className="gap-2"
                    >
                      <FlagComponent country={value} countryName={label} />
                      <span className="flex-1 truncate text-sm">{label}</span>
                      <span className="font-mono text-xs text-slate-500">
                        +{RPNInput.getCountryCallingCode(value)}
                      </span>
                      <CheckIcon
                        className={cn(
                          "ml-1 h-4 w-4 text-orange-600",
                          value === selectedCountry
                            ? "opacity-100"
                            : "opacity-0"
                        )}
                      />
                    </CommandItem>
                  ) : null
                )}
              </CommandGroup>
            </ScrollArea>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function PhoneInput({
  value,
  onChange,
  id = "phone",
  placeholder = "Ingresa tu teléfono",
  defaultCountry = "US",
  className,
}: PhoneInputProps) {
  const normalizedValue =
    value && value.startsWith("+") ? (value as RPNInput.Value) : undefined;

  const hasTyped = Boolean(value && value.length > 3);
  const isValid = value ? isValidPhoneNumber(value) : false;

  return (
    <div className="space-y-1">
      <RPNInput.default
        id={id}
        international
        countryCallingCodeEditable={false}
        defaultCountry={defaultCountry}
        placeholder={placeholder}
        flagComponent={FlagComponent}
        countrySelectComponent={CountrySelect}
        inputComponent={InputComponent}
        value={normalizedValue}
        onChange={(nextValue) => onChange(nextValue ?? "")}
        className={cn("flex w-full", className)}
      />

      {hasTyped && (
        <p
          className={cn(
            "text-[11px] font-medium",
            isValid ? "text-emerald-600" : "text-amber-600"
          )}
        >
          {isValid
            ? "✓ Formato internacional válido"
            : "Faltan dígitos o el formato no corresponde al país seleccionado"}
        </p>
      )}
    </div>
  );
}
