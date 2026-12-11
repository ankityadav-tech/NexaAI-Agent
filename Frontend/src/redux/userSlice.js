
import { createSlice } from "@reduxjs/toolkit";

const userSlice = createSlice({
    name: "user",

    initialState: {
        userData: null,
    },

    reducers: {
        setUserdata: (state, action) => {
            state.userData = action.payload;
        },

        updateUserCredits: (state, action) => {
            if (state.userData) {
                state.userData.credits = action.payload.credits;
                state.userData.totalCredits = action.payload.totalCredits;
                state.userData.plan = action.payload.plan;
            }
        }
    }
});

export const { setUserdata, updateUserCredits } = userSlice.actions;

export default userSlice.reducer;
