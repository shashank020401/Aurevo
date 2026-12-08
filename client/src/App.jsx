import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthLayout, GuestLayout } from "./pages/Layout";
import AuthPage from "./pages/AuthPage";
import Home from "./pages/HomePage";
import BuilderPage from "./pages/BuilderPage";
import PreviewPage from "./pages/PreviewPage";
import PublishPage from "./pages/PublishPage";
import Trademark from "./components/Policies/Trademark";
import Footer from "./components/Footer";
import { Toaster } from "react-hot-toast";
import Guildlines from "./components/Policies/Guildlines";

const App = () => {
  return (
    <>
      <Toaster />
      <Routes>
        {/* Login ROutes */}
        <Route element={<GuestLayout />}>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
        </Route>

        {/* Protected ROutes */}
        <Route element={<AuthLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/builder/:id" element={<BuilderPage />} />
          <Route path="/preview/:id" element={<PreviewPage />} />
        </Route>

        {/* Public Routes */}
        <Route path="/publish/:id" element={<PublishPage />} />
        <Route
          path="/brand-guidelines"
          element={
            <>
              <Guildlines />
              <Footer />
            </>
          }
        />
        <Route
          path="/trademark-policy"
          element={
            <>
              <Trademark />
              <Footer />
            </>
          }
        />

        {/* Catch-All */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

export default App;
