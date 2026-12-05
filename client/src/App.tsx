import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Guides from "./pages/Guides";
import Help from "./pages/Help";
import Home from "./pages/Home";
import Monitoring from "./pages/Monitoring";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/guides">{() => <Guides />}</Route>
      <Route path="/guides/:slug">{params => <Guides slug={params.slug} />}</Route>
      <Route path="/help" component={Help} />
      <Route path="/monitoring" component={Monitoring} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
