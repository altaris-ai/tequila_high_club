import { ArrowRight } from "lucide-react";

interface StepIndicatorProps {
  currentStep: number;
  steps: string[];
}

export default function StepIndicator({ currentStep, steps }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-center gap-1 py-3">
      {steps.map((step, i) => (
        <div key={step} className="flex items-center gap-1">
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
            i <= currentStep ? 'bg-[#e05841] text-white' : 'bg-gray-100 text-gray-400'
          }`}>
            <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">{i + 1}</span>
            {step}
          </div>
          {i < steps.length - 1 && (
            <ArrowRight className={`w-3 h-3 ${i < currentStep ? 'text-[#e05841]' : 'text-gray-300'}`} />
          )}
        </div>
      ))}
    </div>
  );
}
