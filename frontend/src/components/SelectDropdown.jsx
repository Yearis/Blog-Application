"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function SelectDropdown({
    value,
    onChange,
    options = [],
    label = "",
    align = "end",
    className = "",
}) {
    const activeOption =
        options.find((opt) => opt.value === value) ?? options[0];

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <button
                        type="button"
                        className={`inline-flex h-8.5 items-center justify-between gap-2 rounded-lg border border-border/80 bg-card px-3 text-xs font-medium text-foreground shadow-xs transition-all duration-150 hover:border-foreground/25 hover:bg-secondary/60 focus:outline-none focus:ring-2 focus:ring-ring/30 ${className}`}
                    >
                        <span className="flex items-center gap-1.5 whitespace-nowrap">
                            {label && (
                                <span className="text-muted-foreground">
                                    {label}:
                                </span>
                            )}
                            <span>{activeOption?.label ?? ""}</span>
                        </span>
                        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </button>
                }
            />

            <DropdownMenuContent align={align} className="min-w-36 p-1.5">
                {options.map((option) => {
                    const isSelected = option.value === value;
                    return (
                        <DropdownMenuItem
                            key={option.value}
                            onClick={() => onChange(option.value)}
                            className={`flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                                isSelected
                                    ? "bg-secondary text-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            <span>{option.label}</span>
                            {isSelected && (
                                <Check className="h-3.5 w-3.5 shrink-0 text-foreground" />
                            )}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
