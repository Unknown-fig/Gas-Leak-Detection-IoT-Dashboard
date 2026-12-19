import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Check,
  AlertTriangle,
  RotateCcw,
  Lock,
  Delete,
  ShieldAlert,
  Clock,
  KeyRound,
} from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import { audioAlertEngine } from '@/utils/audioAlert';
import { cn } from '@/lib/utils';

export const SecurityPinModal: React.FC = () => {
  const { securityModal, closeSecurityModal, confirmValveAction, gasReading } = useIoT();
  const [pin, setPin] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [failedAttempts, setFailedAttempts] = useState<number>(0);
  const [lockoutSeconds, setLockoutSeconds] = useState<number>(0);

  const isLockedOut = lockoutSeconds > 0;
  const isOpening = securityModal.targetAction === 'OPEN';

  useEffect(() => {
    if (lockoutSeconds <= 0) return;

    const timer = setInterval(() => {
      setLockoutSeconds((prev) => {
        if (prev <= 1) {
          setErrorMessage(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  const handleKeyPress = useCallback((num: string) => {
    if (isLockedOut) return;
    if (pin.length < 4) {
      setErrorMessage(null);
      audioAlertEngine.playKeypadClick(num);
      setPin((prev) => prev + num);
    }
  }, [isLockedOut, pin.length]);

  const handleDelete = useCallback(() => {
    if (isLockedOut) return;
    setErrorMessage(null);
    audioAlertEngine.playKeypadClick();
    setPin((prev) => prev.slice(0, -1));
  }, [isLockedOut]);

  const handleClear = useCallback(() => {
    if (isLockedOut) return;
    setErrorMessage(null);
    audioAlertEngine.playKeypadClick();
    setPin('');
  }, [isLockedOut]);

  const handleSubmit = useCallback((e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLockedOut) return;

    if (pin.length !== 4) {
      setErrorMessage('Please enter the complete 4-digit Security PIN.');
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 400);
      audioAlertEngine.playErrorTone();
      return;
    }

    const result = confirmValveAction(pin);
    if (!result.success) {
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 400);
      audioAlertEngine.playErrorTone();
      setPin('');

      if (newAttempts >= 3) {
        setLockoutSeconds(30);
        setErrorMessage('3 Consecutive Failures: ATM PIN Pad locked out for 30 seconds.');
      } else {
        setErrorMessage(`${result.error || 'Incorrect Authorization PIN.'} (${3 - newAttempts} attempt(s) remaining)`);
      }
    } else {
      audioAlertEngine.playSuccessChime();
      setPin('');
      setErrorMessage(null);
      setFailedAttempts(0);
    }
  }, [isLockedOut, pin, confirmValveAction, failedAttempts]);

  const handleClose = useCallback(() => {
    setPin('');
    setErrorMessage(null);
    setIsShaking(false);
    closeSecurityModal();
  }, [closeSecurityModal]);

  useEffect(() => {
    if (!securityModal.isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [securityModal.isOpen, handleKeyPress, handleDelete, handleSubmit, handleClose]);

  if (!securityModal.isOpen) return null;

  const handleQuickFillPin = () => {
    if (isLockedOut) return;
    setPin('1234');
    setErrorMessage(null);
    audioAlertEngine.playKeypadClick('4');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0A0A]/50 animate-fadeIn">
      <div className="relative w-full max-w-md rounded-xl bg-[#F8F7F4] border border-[#0A0A0A] p-6 overflow-hidden text-[#0A0A0A] shadow-2xl">
        
        {/* Top Bar */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E3DD]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg border border-[#E5E3DD] bg-white text-[#0A0A0A]">
              {isOpening ? <RotateCcw className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-mono font-bold text-[#0A0A0A] text-base flex items-center gap-2">
                2-Step Actuator Auth
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white border border-[#E5E3DD] text-neutral-700">
                  PIN PAD
                </span>
              </h3>
              <p className="text-xs font-mono text-neutral-500">Security Clearance Required</p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-[#0A0A0A] hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Summary Banner */}
        <div className="my-4 p-3 rounded-lg border border-[#E5E3DD] bg-white text-xs leading-relaxed font-mono">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#0A0A0A]" />
            <div>
              <span className="font-bold uppercase tracking-wider block text-[#0A0A0A]">
                {isOpening ? 'Request: Open Solenoid Gas Valve' : 'Request: Emergency Manual Cutoff'}
              </span>
              <p className="mt-1 text-neutral-600 leading-normal">
                {isOpening
                  ? `Re-opening pressurized manifold. Current telemetry: ${gasReading.ppm} PPM.`
                  : 'Isolating gas supply line immediately.'}
              </p>
            </div>
          </div>
        </div>

        {/* PIN Input & Keypad Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-center">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-neutral-500 mb-2">
              <span className="flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-[#0A0A0A]" /> Enter 4-Digit PIN
              </span>
              <button
                type="button"
                onClick={handleQuickFillPin}
                disabled={isLockedOut}
                className={cn(
                  "underline font-semibold text-[#0A0A0A] hover:text-neutral-600 transition-colors",
                  isLockedOut && "opacity-40 cursor-not-allowed"
                )}
                title="Click to auto-fill default demo PIN"
              >
                Demo PIN: 1234
              </button>
            </div>

            {/* Masked Dot Indicators */}
            <div className={cn(
              "flex items-center justify-center gap-3.5 my-3 p-3 rounded-lg bg-white border border-[#E5E3DD] transition-all",
              isShaking && "animate-pin-shake border-[#0A0A0A]"
            )}>
              {[0, 1, 2, 3].map((idx) => {
                const isFilled = pin.length > idx;
                return (
                  <div
                    key={idx}
                    className={cn(
                      "w-12 h-14 rounded-lg border-2 flex items-center justify-center transition-all duration-150 select-none",
                      isLockedOut
                        ? "border-neutral-300 bg-[#F3F2EE] text-neutral-400"
                        : isFilled
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                        : "border-[#E5E3DD] bg-[#F8F7F4] text-neutral-300"
                    )}
                  >
                    {isFilled ? (
                      <span className="w-3.5 h-3.5 rounded-full bg-white" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-neutral-300" />
                    )}
                  </div>
                );
              })}
            </div>

            {isLockedOut ? (
              <div className="p-2.5 rounded-lg bg-[#0A0A0A] border border-[#0A0A0A] text-white text-xs font-mono flex items-center justify-center gap-2 mt-2">
                <Clock className="w-4 h-4" />
                <span>Security Lockout Active: {lockoutSeconds}s remaining</span>
              </div>
            ) : errorMessage ? (
              <p className="text-xs text-[#0A0A0A] font-bold mt-1 font-mono flex items-center justify-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                {errorMessage}
              </p>
            ) : (
              <p className="text-[11px] text-neutral-500 font-mono mt-1">
                Use Keypad buttons below or keyboard numpad (0–9)
              </p>
            )}
          </div>

          {/* Interactive Numerical Keypad */}
          <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                type="button"
                key={digit}
                disabled={isLockedOut}
                onClick={() => handleKeyPress(digit)}
                className={cn(
                  "h-12 rounded-lg bg-white border border-[#E5E3DD] text-[#0A0A0A] font-mono font-bold text-lg transition-colors active:scale-95 select-none",
                  isLockedOut
                    ? "opacity-40 cursor-not-allowed text-neutral-400"
                    : "hover:bg-[#0A0A0A] hover:text-white hover:border-[#0A0A0A]"
                )}
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              disabled={isLockedOut}
              onClick={handleClear}
              className={cn(
                "h-12 rounded-lg bg-[#F3F2EE] border border-[#E5E3DD] text-neutral-600 font-mono text-xs uppercase font-bold transition-colors active:scale-95 select-none",
                isLockedOut ? "opacity-40 cursor-not-allowed" : "hover:bg-white hover:text-[#0A0A0A]"
              )}
            >
              Clear
            </button>

            <button
              type="button"
              disabled={isLockedOut}
              onClick={() => handleKeyPress('0')}
              className={cn(
                "h-12 rounded-lg bg-white border border-[#E5E3DD] text-[#0A0A0A] font-mono font-bold text-lg transition-colors active:scale-95 select-none",
                isLockedOut
                  ? "opacity-40 cursor-not-allowed text-neutral-400"
                  : "hover:bg-[#0A0A0A] hover:text-white hover:border-[#0A0A0A]"
              )}
            >
              0
            </button>

            <button
              type="button"
              disabled={isLockedOut}
              onClick={handleDelete}
              className={cn(
                "h-12 rounded-lg bg-[#F3F2EE] border border-[#E5E3DD] text-neutral-600 flex items-center justify-center transition-colors active:scale-95 select-none",
                isLockedOut ? "opacity-40 cursor-not-allowed" : "hover:bg-white hover:text-[#0A0A0A]"
              )}
              title="Backspace"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3 pt-2 font-mono">
            <button
              type="button"
              onClick={handleClose}
              className="w-1/2 py-2.5 rounded-lg border border-[#D8D5CE] bg-white hover:bg-[#F3F2EE] text-[#0A0A0A] font-medium text-xs transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={pin.length !== 4 || isLockedOut}
              className={cn(
                "w-1/2 py-2.5 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-colors select-none border",
                pin.length === 4 && !isLockedOut
                  ? "bg-[#0A0A0A] hover:bg-neutral-800 text-white border-[#0A0A0A]"
                  : "bg-[#F3F2EE] text-neutral-400 border-[#E5E3DD] cursor-not-allowed"
              )}
            >
              <Check className="w-4 h-4" />
              <span>Confirm &amp; Authorize</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
