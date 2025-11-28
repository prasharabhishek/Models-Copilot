import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type Login, type User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [isRegistering, setIsRegistering] = useState(false);

  // Check if user is already authenticated
  const { data: currentUser, isLoading: isLoadingUser } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  useEffect(() => {
    if (currentUser) {
      setLocation("/chat");
    }
  }, [currentUser, setLocation]);

  const form = useForm<Login>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: Login) => {
      const response = await apiRequest("POST", "/api/auth/login", data);
      return await response.json();
    },
    onSuccess: () => {
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Login failed",
        description: error.message || "Invalid email or password",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: Login) => {
      const response = await apiRequest("POST", "/api/auth/register", data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Account created",
        description: "Your account has been created successfully",
      });
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Registration failed",
        description: error.message || "Failed to create account",
      });
    },
  });

  const onSubmit = (data: Login) => {
    if (isRegistering) {
      registerMutation.mutate(data);
    } else {
      loginMutation.mutate(data);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative">
      <div
        className="fixed bottom-10 left-10 cursor-pointer"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      >
        {theme === "dark" ? (
          <Sun className="h-5 w-5" />
        ) : (
          <Moon className="h-5 w-5" />
        )}
      </div>

      <div className="w-full max-w-[322px] space-y-8">
        <div className="text-center space-y-2">
          <h1 className="mb-4 text-center text-3xl font-semibold text-black dark:text-white">
            {isRegistering ? "Create your account" : "Welcome back"}
          </h1>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              {/* <Label htmlFor="email" className="text-sm text-foreground">
                Email address
              </Label> */}
              <Input
                id="email"
                type="email"
                placeholder="Email address"
                className="bg-card border-input"
                data-testid="input-email"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              {/* <Label htmlFor="password" className="text-sm text-foreground">
                Password
              </Label> */}
              <Input
                id="password"
                type="password"
                placeholder="Password"
                className="bg-card border-input"
                data-testid="input-password"
                {...form.register("password")}
              />
              {form.formState.errors.password && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>
          </div>

          {!isRegistering && (
            <button
              type="button"
              className="text-sm text-primary hover-elevate"
              data-testid="link-forgot-password"
            >
              Forgot Password?
            </button>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={loginMutation.isPending || registerMutation.isPending}
            data-testid={isRegistering ? "button-register" : "button-login"}
          >
            {loginMutation.isPending || registerMutation.isPending
              ? isRegistering
                ? "Creating account..."
                : "Signing in..."
              : "Continue"}
          </Button>
        </form>

        <div className="text-center">
          <button
            onClick={() => setIsRegistering(!isRegistering)}
            className="text-sm text-muted-foreground hover:text-foreground"
            data-testid="toggle-register"
          >
            {isRegistering
              ? "Already have an account? Sign in"
              : "Don't have an account? Sign up"}
          </button>
        </div>

        <div className="text-center pt-8">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <span className="text-primary">🌱</span>
            Powered by Gridlines Agent
          </p>
        </div>
      </div>
    </div>
  );
}
