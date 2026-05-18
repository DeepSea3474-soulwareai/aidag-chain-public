import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider }   from "wagmi";
import { Toaster }         from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect }       from "react";
import { wagmiConfig }     from "./lib/wagmi";
import "./lib/i18n";

import NotFound    from "@/pages/not-found";
import Dashboard   from "@/pages/Dashboard";
import Whitepaper  from "@/pages/Whitepaper";
import Governance  from "@/pages/Governance";
import Explorer    from "@/pages/Explorer";
import FounderChat from "@/pages/FounderChat";
import SoulwareAI  from "@/pages/SoulwareAI";
import Presale     from "@/pages/Presale";
import Roadmap     from "@/pages/Roadmap";
import TestExplorer from "@/pages/TestExplorer";
import NavHeader   from "@/components/NavHeader";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 5000 } },
});

function Router() {
  return (
    <>
      <NavHeader />
      <Switch>
        <Route path="/"           component={Dashboard}   />
        <Route path="/presale"    component={Presale}     />
        <Route path="/explorer"   component={Explorer}    />
        <Route path="/governance" component={Governance}  />
        <Route path="/chat"       component={FounderChat} />
        <Route path="/whitepaper" component={Whitepaper}  />
        <Route path="/soulwareai" component={SoulwareAI}  />
        <Route path="/roadmap"      component={Roadmap}     />
        <Route path="/test-explorer" component={TestExplorer} />
        <Route                    component={NotFound}    />
      </Switch>
    </>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default App;
