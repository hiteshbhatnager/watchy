import "./App.css";
import { Layout } from "./components/Layout";
import { AuthProvider } from "./context/AuthContext";
import { HomePage } from "./pages/HomePage";

function App() {
  return (
    <AuthProvider>
      <Layout>
        <HomePage />
      </Layout>
    </AuthProvider>
  );
}

export default App;
