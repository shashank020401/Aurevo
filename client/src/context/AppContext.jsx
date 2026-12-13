import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import api from "../api/api";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import debounce from "lodash.debounce";

const AppContext = createContext(undefined);

function getApiErrorMessage(error, fallback) {
  const response = error?.response;
  const details = response?.data?.error;
  const message = typeof details === "string" ? details : details?.message;
  if (typeof message === "string" && message.trim()) return message;
  if (response?.status === 404) return "The server endpoint could not be reached.";
  return fallback;
}

export function AppContextProvider({ children }) {
  const navigate = useNavigate();

  // Auth States
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  //States
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [activeProject, setActiveProject] = useState(null);
  const [loadingActiveProject, setLoadingActiveProject] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [generatingProject, setGeneratingProject] = useState(false);
  const [activeFile, setActiveFile] = useState("/App.js");
  const [showCode, setShowCode] = useState(false);

  // Auth Actions
  const checkSession = useCallback(async () => {
    try {
      const { data } = await api.get("/api/auth/me");
      setUser(data.user);
    } catch (error) {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, []);

  const login = async (email, password) => {
    try {
      const { data } = await api.post("/api/auth/login", {
        email,
        password,
      });

      // Update user only after successful API response
      setUser(data.user);

      toast.success("Welcome Back !!");
      navigate("/");
    } catch (err) {
      console.error("Login Failed:", err);

      const errMsg = getApiErrorMessage(err, "Login Failed");

      toast.error(errMsg);
      throw new Error(errMsg);
    }
  };

  const register = async (name, email, password) => {
    try {
      const { data } = await api.post("/api/auth/register", {
        name,
        email,
        password,
      });

      setUser(data.user);

      toast.success("Account Created Successfully !!");
      navigate("/");
    } catch (err) {
      console.error("Registration Failed:", err);

      const errMsg = getApiErrorMessage(err, "Registration Failed");

      toast.error(errMsg);
      throw new Error(errMsg);
    }
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
      setUser(null);
      setProjects([]);
      setActiveProject(null);
      toast.success("Logged Out Sucessfully!!");
      navigate("/login");
    } catch (err) {
      console.error("Logout Failed:", err);
      toast.error("Logout Failed!!");
    }
  };

  // Projects Actions
  const loadProjects = async () => {
    try {
      const { data } = await api.get("/api/projects");
      setProjects(data);
    } catch (err) {
      console.error("Failed To List Projects:", err);
      toast.error("Failed To Load Projects List!!");
    } finally {
      setLoadingProjects(false);
    }
  };

  const loadProject = async (id, silent = false) => {
    if (!user) return;
    if (!silent) setLoadingActiveProject(true);

    try {
      const { data } = await api.get(`/api/projects/${id}`);
      setActiveProject(data);

      // Default File Selection
      const files = Object.keys(data.files);
      if (files.length > 0) {
        setActiveFile((prev) => {
          if (files.includes(prev)) return prev;
          if (files.includes("/App.js")) return "/App.js";
          return files[0];
        });
      }
    } catch (err) {
      console.error("Failed To Load Project: ", err);
      if (!silent) {
        toast.error("Failed To Load Project Details");
        navigate("/");
      }
    } finally {
      if (!silent) setLoadingActiveProject(false);
    }
  };

  // Automatically Poll Active Proj Status If Generating or Pending
  useEffect(() => {
    if (!activeProject?._id || !user) return;

    const isOngoing =
      activeProject.status === "generating" ||
      activeProject.status === "pending" ||
      activeProject.status === "revising";
    if (isOngoing) {
      setChatLoading(true);
      const interval = setInterval(() => {
        loadProject(activeProject._id, true);
      }, 2000);
      return () => clearInterval(interval);
    } else {
      setChatLoading(false);
    }
  }, [activeProject?.id, activeProject?.status, loadProject, user]);

  const handleGenerate = useCallback(
    async (prompt) => {
      if (!user) return;

      setGeneratingProject(true);

      try {
        const { data } = await api.post("/api/projects", { prompt });
        toast.success("AI Agent Is Planning Structure...");
        navigate(`/builder/${data._id}`);
      } catch (err) {
        console.error("Failed To Generate Project:", err);
        toast.error(getApiErrorMessage(err, "Failed To Generate Project"));
      } finally {
        setGeneratingProject(false);
      }
    },
    [navigate, user],
  );

  const handleDelete = useCallback(
    async (id) => {
      if (!user) return;

      setGeneratingProject(true);

      try {
        const { data } = await api.delete(`/api/projects/${id}`);
        setProjects((prev) => prev.filter((p) => p._id !== id));
        toast.success("Project Deleted Successfully !!");
      } catch (err) {
        console.error("Failed To Delete Project:", err);
        toast.error(getApiErrorMessage(err, "Failed To Delete Project"));
      }
    },
    [user],
  );

  const handleChat = useCallback(
    async (prompt) => {
      if (!activeProject || !user) return;
      setChatLoading(true);

      try {
        const { data } = await api.post(
          `/api/projects/${activeProject._id}/chat`,
          { prompt },
        );
        setActiveProject(data);
        if (data.errors && data.errors.length > 0) {
          toast.error(`${data.errors.length} Revision Patch(es) Failed`);
        } else {
          toast.success(`Updated To Version ${data.version}`);
        }
      } catch (err) {
        console.error("Revision Request Failed:", err);
        toast.error(getApiErrorMessage(err, "Revision Request Failed"));
      } finally {
        setChatLoading(false);
      }
    },
    [activeProject, user],
  );

  const debouncedSave = React.useMemo(
    () =>
      debounce(async (files, id) => {
        try {
          await api.put(`/api/projects/${id}/files`, { files });
        } catch (err) {
          console.error("Failed To Auto-Save Files:", err);
          toast.error("Failed To Save Code Modificationd");
        }
      }, 1000),
    [],
  );

  useEffect(() => {
    return () => {
      debouncedSave.flush();
    };
  }, [debouncedSave]);

  const updateProjectFiles = useCallback(
    async (files) => {
      if (!activeProject || !user) return;
      debouncedSave(files, activeProject._id);
    },
    [activeProject, user, debouncedSave],
  );

  return (
    <AppContext.Provider
      value={{
        user,
        loadingUser,
        login,
        logout,
        register,
        projects,
        loadProjects,
        activeProject,
        loadingActiveProject,
        chatLoading,
        generatingProject,
        activeFile,
        showCode,
        setActiveFile,
        setShowCode,
        loadingProjects,
        loadProject,
        handleGenerate,
        handleDelete,
        updateProjectFiles,
        handleChat
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);

  if (context === undefined) {
    throw new Error("useAppContext Must Be Used WithIn An AppContextProvider");
  }

  return context;
}
