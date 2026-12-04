// This pinia store contains state with respect to whether a user is logged in 
import { defineStore } from 'pinia'
import { useToast } from 'vue-toastification'
import { loginUser, logoutUser, setAuthHeader } from '../api/api' // import API calls
import jwt_decode from 'jwt-decode'; // import JSON Web Token decoder to decode the token into the user's information

//Notifications
const toast = useToast()

// Defining a store
export const useLoggedInUserStore = defineStore({
  id: 'loggedInUser',
  state: () => {
    return {
      name: "",
      role: "",
      isLoggedIn: false
    }
  },
  actions: {
    restoreSession() {
  const token = localStorage.getItem("authToken");

  // If no token exists, the user is not logged in
  if (!token) {
    return;
  }

  try {
    // Decode the saved JWT to get the user's information
    const decodedToken = jwt_decode(token);

    // Check whether the token has an expiration time
    // and whether it has expired
    if (!decodedToken.exp || decodedToken.exp * 1000 <= Date.now()) {
      logoutUser();
      return;
    }

    // Restore the Axios Authorization header
    setAuthHeader(token);

    // Restore the user's login state
    this.$patch({
      isLoggedIn: true,
      role: decodedToken.role,
      name: decodedToken.name
    });

  } catch (error) {
    // If the token cannot be decoded, clear it
    logoutUser();
  }
},
    async login(username, password) {
      try {
        const token = await loginUser(username, password);
        // Get the user's name and role from the JWT token
        const decodedToken = jwt_decode(token);
        this.$patch({
          isLoggedIn: true,
          role: decodedToken.role,
          name: decodedToken.name
        });
        this.$router.push("/");
        toast.success("Login Sucessful!")

      } catch ( error ) {
        toast.error(error.message)
      }
    },
    logout() {
      logoutUser();
      // Reset value after user log out
      this.$patch({
        name: "",
        role: "",
        isLoggedIn: false
      });
      this.$router.push("/");
      toast.info("You have been logged out!")
    }
  },
});
