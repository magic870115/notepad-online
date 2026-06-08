import { SignIn } from "@clerk/nextjs"

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center editor-workspace-mesh relative overflow-hidden">
      <div className="relative z-10 w-full max-w-md p-6">
        <div className="flex flex-col items-center mb-6">
          <div className="w-10 h-10 rounded-xl bg-nd-accent flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)] mb-3">
            <span className="text-white font-semibold text-lg">N</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-nd-text-primary">Welcome to Nodepad</h1>
          <p className="text-sm text-nd-text-secondary mt-1">Sign in to access your collaborative workspace</p>
        </div>
        <SignIn
          appearance={{
            elements: {
              rootBox: "mx-auto w-full shadow-nd-md border border-nd-border rounded-xl overflow-hidden bg-nd-surface",
              cardBox: "w-full",
              card: "bg-nd-surface shadow-none border-none p-8",
              headerTitle: "hidden",
              headerSubtitle: "hidden",
              socialButtonsBlockButton: "border border-nd-border hover:bg-nd-hover transition-all duration-300 rounded-lg text-nd-text-secondary text-sm font-medium py-2.5",
              formButtonPrimary: "bg-nd-accent hover:bg-nd-accent-hover active:scale-95 transition-all duration-300 text-white rounded-lg py-2.5 font-medium shadow-none",
              footerActionLink: "text-nd-accent hover:text-nd-accent-hover font-medium",
              formFieldInput: "border border-nd-border focus:ring-1 focus:ring-nd-accent focus:border-nd-accent rounded-lg bg-nd-surface text-nd-text-primary py-2.5 text-sm",
              dividerLine: "bg-nd-border",
              dividerText: "text-nd-text-tertiary text-xs uppercase font-medium",
            }
          }}
        />
      </div>
    </div>
  )
}
