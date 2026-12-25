"use client";

import { useRef } from "react";

const DEFAULT_LENGTH = 6;

export default function OtpInput({
    digits,
    onChangeDigits,
    onErrorClear,
    length = DEFAULT_LENGTH,
}) {
    const inputRefs = useRef([]);

    function handleDigitChange(index, value) {
        const digit = value.replace(/\D/g, "").slice(-1);
        const next = [...digits];
        next[index] = digit;
        onChangeDigits(next);
        onErrorClear?.();

        if (digit && index < length - 1) {
            inputRefs.current[index + 1]?.focus();
        }
    }

    function handleKeyDown(index, e) {
        if (e.key === "Backspace") {
            if (digits[index]) {
                const next = [...digits];
                next[index] = "";
                onChangeDigits(next);
            } else if (index > 0) {
                inputRefs.current[index - 1]?.focus();
            }
        } else if (e.key === "ArrowLeft" && index > 0) {
            inputRefs.current[index - 1]?.focus();
        } else if (e.key === "ArrowRight" && index < length - 1) {
            inputRefs.current[index + 1]?.focus();
        }
    }

    function handlePaste(e) {
        e.preventDefault();
        const pasted = e.clipboardData
            .getData("text")
            .replace(/\D/g, "")
            .slice(0, length);

        if (!pasted) return;

        const next = Array(length).fill("");
        for (let i = 0; i < pasted.length; i++) {
            next[i] = pasted[i];
        }
        onChangeDigits(next);
        onErrorClear?.();

        const focusIndex = Math.min(pasted.length, length - 1);
        inputRefs.current[focusIndex]?.focus();
    }

    return (
        <div
            className="flex items-center justify-center gap-2"
            onPaste={handlePaste}
        >
            {digits.map((digit, index) => (
                <input
                    key={index}
                    ref={(el) => {
                        inputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    aria-label={`Digit ${index + 1}`}
                    className="h-12 w-11 rounded-lg border border-border bg-background text-center text-lg font-semibold text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
                />
            ))}
        </div>
    );
}
