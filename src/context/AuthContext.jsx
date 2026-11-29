
import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState
} from "react";

import { supabase } from "../config/supabase";

const AuthContext = createContext(null);

const ACCOUNT_CHECK_INTERVAL = 30000;


export function AuthProvider({ children }) {

    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);

    const [sessionLoading, setSessionLoading] =
        useState(true);

    const [profileLoading, setProfileLoading] =
        useState(true);

    const currentUserIdRef = useRef(null);


    
    // Monitor authentication session
    

    useEffect(() => {

        let active = true;

        const {
            data: { subscription }
        } = supabase.auth.onAuthStateChange(
            (event, session) => {

                if (active) {

                    currentUserIdRef.current =
                        session?.user?.id ?? null;

                    setUser(session?.user ?? null);

                    setSessionLoading(false);

                }

            }
        );

        supabase.auth.getSession().then(({ data }) => {

            if (active) {

                currentUserIdRef.current =
                    data.session?.user?.id ?? null;

                setUser(data.session?.user ?? null);

                setSessionLoading(false);

            }

        }).catch(error => {

            console.error(
                "Session retrieval error:",
                error.message
            );

            if (active) {
                setSessionLoading(false);
            }

        });

        return () => {

            active = false;

            subscription.unsubscribe();

        };

    }, []);


    const userId = user?.id;


    
    // Load profile and monitor account status
    

    useEffect(() => {

        let active = true;

        let checking = false;

        let initialCheckCompleted = false;


        setProfile(null);

        setProfileLoading(true);


        if (!userId) {

            setProfileLoading(false);

            return;

        }


        
        // Automatically log out inactive accounts
        

        async function forceLogout() {

            if (
                !active ||
                currentUserIdRef.current !== userId
            ) {
                return;
            }

            setProfile(null);

            try {

                const { error } =
                    await supabase.auth.signOut({
                        scope: "local"
                    });

                if (error) {

                    console.error(
                        "Automatic logout error:",
                        error.message
                    );

                }

            } catch (error) {

                console.error(
                    "Automatic logout error:",
                    error.message
                );

            } finally {

                if (
                    active &&
                    currentUserIdRef.current === userId
                ) {

                    currentUserIdRef.current = null;

                    setUser(null);

                    setProfile(null);

                    setProfileLoading(false);

                }

            }

        }


        
        // Retrieve latest account status
        

        async function checkAccountStatus() {

            if (
                !active ||
                checking ||
                currentUserIdRef.current !== userId
            ) {
                return;
            }

            checking = true;

            try {

                const { data, error } = await supabase

                    .from("profiles")

                    .select("*")

                    .eq("id", userId)

                    .maybeSingle();


                if (
                    !active ||
                    currentUserIdRef.current !== userId
                ) {
                    return;
                }


                // Do not log out users solely because
                // of temporary network or database errors.

                if (error) {

                    console.error(
                        "Account status check error:",
                        error.message
                    );

                    return;

                }


                // Profile no longer exists.

                if (!data) {

                    await forceLogout();

                    return;

                }


                // Account is suspended, pending or rejected.

                if (data.account_status !== "active") {

                    await forceLogout();

                    return;

                }


                // Account is active.
                // Refresh profile and role information.

                setProfile(data);

                initialCheckCompleted = true;

                setProfileLoading(false);


            } catch (error) {

                console.error(
                    "Unexpected account status error:",
                    error.message
                );

            } finally {

                checking = false;

                if (
                    active &&
                    initialCheckCompleted
                ) {

                    setProfileLoading(false);

                }

            }

        }


        
        // Check immediately after login
        

        checkAccountStatus();


        
        // Check every 30 seconds
        

        const interval = setInterval(() => {

            if (
                document.visibilityState === "visible"
            ) {

                checkAccountStatus();

            }

        }, ACCOUNT_CHECK_INTERVAL);


        
        // Check when returning to the browser tab
        

        function handleVisibilityChange() {

            if (
                document.visibilityState === "visible"
            ) {

                checkAccountStatus();

            }

        }


        
        // Check when browser regains focus
        

        function handleWindowFocus() {

            checkAccountStatus();

        }


        
        // Check when internet connection returns
        

        function handleOnline() {

            checkAccountStatus();

        }


        document.addEventListener(
            "visibilitychange",
            handleVisibilityChange
        );

        window.addEventListener(
            "focus",
            handleWindowFocus
        );

        window.addEventListener(
            "online",
            handleOnline
        );


        
        // Clean up listeners and timer
        

        return () => {

            active = false;

            clearInterval(interval);

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

            window.removeEventListener(
                "focus",
                handleWindowFocus
            );

            window.removeEventListener(
                "online",
                handleOnline
            );

        };

    }, [userId]);


    
    // Shared login
    

    async function login(email, password) {

        const { data, error } =
            await supabase.auth.signInWithPassword({
                email,
                password
            });

        if (error) {

            throw error;

        }

        const {
            data: userProfile,
            error: profileError
        } = await supabase

            .from("profiles")

            .select("*")

            .eq("id", data.user.id)

            .single();


        if (
            profileError ||
            userProfile?.account_status !== "active"
        ) {

            await supabase.auth.signOut({
                scope: "local"
            });

            throw new Error(
                "Your account is not approved or active."
            );

        }


        currentUserIdRef.current = data.user.id;

        setUser(data.user);

        setProfile(userProfile);

        setProfileLoading(false);

        return userProfile;

    }


    
    // Logout
    

    async function logout() {

        const { error } = await supabase.auth.signOut();

        if (error) throw error;

        currentUserIdRef.current = null;

        setUser(null);

        setProfile(null);

        setProfileLoading(false);

    }


    
    // Account access and role permissions
    

    const hasActiveProfile =

        Boolean(user) &&

        profile?.id === user.id &&

        profile?.account_status === "active";


    const loading =

        sessionLoading ||

        profileLoading ||

        (Boolean(user) && profile?.id !== user.id);


    const isUserAdmin =

        hasActiveProfile &&

        profile?.role === "user_admin";


    const isPlatformManager =

        hasActiveProfile &&

        profile?.role === "platform_manager";


    const isPlantEnthusiast =

        hasActiveProfile &&

        profile?.role === "plant_enthusiast";


    
    // Authentication context provider
    

    return (

        <AuthContext.Provider

            value={{

                user,

                profile,

                loading,

                isUserAdmin,

                isPlatformManager,

                isPlantEnthusiast,

                login,

                logout

            }}

        >

            {children}

        </AuthContext.Provider>

    );

}


export function useAuth() {

    return useContext(AuthContext);

}
