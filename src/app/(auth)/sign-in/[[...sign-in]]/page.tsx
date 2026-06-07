import { SignIn } from "@clerk/nextjs"

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center editor-workspace-mesh relative overflow-hidden">
      <div className="relative z-10 w-full max-w-md p-6">
        <div className="flex flex-col items-center mb-6">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)] mb-3">
            <span className="text-white font-semibold text-lg">N</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Welcome to Nodepad</h1>
          <p className="text-sm text-text-secondary mt-1">Sign in to access your collaborative workspace</p>
        </div>
        <SignIn
          appearance={{
            elements: {
              rootBox: "mx-auto w-full shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-border rounded-xl overflow-hidden bg-surface",
              cardBox: "w-full",
              card: "bg-surface shadow-none border-none p-8",
              headerTitle: "hidden",
              headerSubtitle: "hidden",
              socialButtonsBlockButton: "border border-border hover:bg-hover transition-all duration-300 rounded-lg text-text-secondary text-sm font-medium py-2.5",
              formButtonPrimary: "bg-accent hover:bg-accent-hover active:scale-95 transition-all duration-300 text-white rounded-lg py-2.5 font-medium shadow-none",
              footerActionLink: "text-accent hover:text-accent-hover font-medium",
              formFieldInput: "border border-border focus:ring-1 focus:ring-accent focus:border-accent rounded-lg bg-surface text-text-primary py-2.5 text-sm",
              dividerLine: "bg-border",
              dividerText: "text-text-tertiary text-xs uppercase font-medium",
            }
          }}
        />
      </div>
    </div>
  )
}
