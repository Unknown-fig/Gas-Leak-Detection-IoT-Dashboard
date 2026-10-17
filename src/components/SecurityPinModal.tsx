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

  // Handle Countdown Lockout Timer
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

  // Auto-focus and keyboard capture (Digits 0-9, Backspace, Enter, Escape)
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

  // Demo auto-fill PIN
  const handleQuickFillPin = () => {
    if (isLockedOut) return;
    setPin('1234');
    setErrorMessage(null);
    audioAlertEngine.playKeypadClick('4');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md rounded-3xl glass-panel border border-slate-700/80 shadow-2xl p-6 sm:p-7 overflow-hidden">
        
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className={cn(
              "p-2.5 rounded-2xl border",
              isOpening
                ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                : "bg-rose-500/20 border-rose-500/40 text-rose-400"
            )}>
              {isOpening ? <RotateCcw className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-100 text-lg flex items-center gap-2">
                2-Step Actuator Authorization
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  ATM PIN PAD
                </span>
              </h3>
              <p className="text-xs text-slate-400">Security Clearance Required for Valve Actuation</p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Summary Banner */}
        <div className={cn(
          "my-4 p-3.5 rounded-2xl border text-xs leading-relaxed transition-all",
          isOpening
            ? "bg-emerald-950/40 border-emerald-800/80 text-emerald-200"
            : "bg-rose-950/40 border-rose-800/80 text-rose-200"
        )}>
          <div className="flex items-start gap-2.5">
            <AlertTriangle className={cn(
              "w-4 h-4 shrink-0 mt-0.5",
              isOpening ? "text-emerald-400" : "text-rose-400"
            )} />
            <div>
              <span className="font-bold uppercase tracking-wider block">
                {isOpening ? 'Request: Open Solenoid Gas Valve' : 'Request: Emergency Manual Cutoff'}
              </span>
              <p className="mt-1 text-slate-300 leading-normal">
                {isOpening
                  ? `You are requesting to RE-OPEN the pressurized LPG manifold. Current sensor telemetry is ${gasReading.ppm} PPM. Verify line integrity before confirming.`
                  : 'You are requesting to ISOLATE the gas supply line. All downstream combustion equipment will lose fuel pressure immediately.'}
              </p>
            </div>
          </div>
        </div>

        {/* PIN Input & Keypad Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-center">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-slate-400 mb-2">
              <span className="flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-cyan-400" /> Enter 4-Digit Security PIN
              </span>
              <button
                type="button"
                onClick={handleQuickFillPin}
                disabled={isLockedOut}
                className={cn(
                  "underline font-semibold text-cyan-400 hover:text-cyan-300 transition-colors",
                  isLockedOut && "opacity-40 cursor-not-allowed"
                )}
                title="Click to auto-fill default demo PIN"
              >
                Demo PIN: 1234
              </button>
            </div>

            {/* Masked Dot Indicators Container (with Error Shake) */}
            <div className={cn(
              "flex items-center justify-center gap-3.5 my-3 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 transition-all",
              isShaking && "animate-pin-shake border-rose-500 bg-rose-950/30",
              isLockedOut && "border-amber-500/50 bg-amber-950/20"
            )}>
              {[0, 1, 2, 3].map((idx) => {
                const isFilled = pin.length > idx;
                return (
                  <div
                    key={idx}
                    className={cn(
                      "w-12 h-14 rounded-2xl border-2 flex items-center justify-center transition-all duration-200 select-none",
                      isLockedOut
                        ? "border-amber-700/60 bg-amber-950/30 text-amber-500"
                        : isFilled
                        ? "border-cyan-400 bg-cyan-950/40 text-cyan-300 shadow-lg shadow-cyan-950 scale-105"
                        : "border-slate-800 bg-slate-950/60 text-slate-600"
                    )}
                  >
                    {isFilled ? (
                      <span className="w-4 h-4 rounded-full bg-cyan-400 shadow-md shadow-cyan-400/80 animate-pulse" />
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Error Message or Lockout Countdown Badge */}
            {isLockedOut ? (
              <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-mono flex items-center justify-center gap-2 animate-pulse mt-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Security Lockout Active: {lockoutSeconds}s remaining</span>
              </div>
            ) : errorMessage ? (
              <p className="text-xs text-rose-400 font-medium mt-1 font-mono flex items-center justify-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                {errorMessage}
              </p>
            ) : (
              <p className="text-[11px] text-slate-400 font-mono mt-1">
                Use ATM Keypad buttons below or keyboard numpad (0–9)
              </p>
            )}
          </div>

          {/* ATM-Style Interactive Numerical Keypad */}
          <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                type="button"
                key={digit}
                disabled={isLockedOut}
                onClick={() => handleKeyPress(digit)}
                className={cn(
                  "h-12 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 font-mono font-bold text-lg transition-all active:scale-95 shadow-sm select-none",
                  isLockedOut
                    ? "opacity-40 cursor-not-allowed text-slate-600"
                    : "hover:bg-slate-800 hover:border-slate-700 hover:text-cyan-300"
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
                "h-12 rounded-2xl bg-slate-900/60 border border-slate-800 text-slate-400 font-mono text-xs uppercase font-bold transition-all active:scale-95 select-none",
                isLockedOut
                  ? "opacity-40 cursor-not-allowed"
                  : "hover:bg-slate-800 hover:text-slate-200"
              )}
            >
              Clear
            </button>

            <button
              type="button"
              disabled={isLockedOut}
              onClick={() => handleKeyPress('0')}
              className={cn(
                "h-12 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 font-mono font-bold text-lg transition-all active:scale-95 select-none",
                isLockedOut
                  ? "opacity-40 cursor-not-allowed text-slate-600"
                  : "hover:bg-slate-800 hover:border-slate-700 hover:text-cyan-300"
              )}
            >
              0
            </button>

            <button
              type="button"
              disabled={isLockedOut}
              onClick={handleDelete}
              className={cn(
                "h-12 rounded-2xl bg-slate-900/60 border border-slate-800 text-slate-400 flex items-center justify-center transition-all active:scale-95 select-none",
                isLockedOut
                  ? "opacity-40 cursor-not-allowed"
                  : "hover:bg-slate-800 hover:text-slate-200"
              )}
              title="Backspace"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="w-1/2 py-2.5 rounded-2xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 font-medium text-sm transition-all"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={pin.length !== 4 || isLockedOut}
              className={cn(
                "w-1/2 py-2.5 rounded-2xl font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-md select-none",
                pin.length === 4 && !isLockedOut
                  ? isOpening
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950 border border-emerald-400/40 active:scale-98"
                    : "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950 border border-rose-400/40 active:scale-98"
                  : "bg-slate-800 text-slate-500 border border-slate-800 cursor-not-allowed"
              )}
            >
              <Check className="w-4 h-4" />
              <span>Confirm & Authorize</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
