const axios = require('axios');
require('dotenv').config(); // To access process.env

const ISBN_API_BASE_URL = process.env.ISBN_API_BASE_URL || 'http://data.isbn.work/openApi';
const APP_KEY = process.env.ISBN_API_APP_KEY;

async function fetchBookInfoByIsbn(isbn) {
    if (!APP_KEY) {
        console.error("ISBN_API_APP_KEY is not defined in .env");
        throw new Error("ISBN API configuration missing.");
    }
    try {
        const response = await axios.get(`${ISBN_API_BASE_URL}/getInfoByIsbn`, {
            params: {
                isbn: isbn,
                appKey: APP_KEY
            }
        });

        if (response.data && response.data.success && response.data.code === 0) {
            return response.data.data; // Return the book data object
        } else if (response.data && response.data.code === 103) { // Code 103 for "book not found"
             console.warn(`ISBN API: Book not found for ISBN ${isbn}. Message: ${response.data.msg}`);
             return null; // Or throw a specific "not found" error
        }
        else {
            console.error("Error from ISBN API:", response.data);
            throw new Error(response.data.msg || "Failed to fetch book info from ISBN API.");
        }
    } catch (error) {
        console.error("Axios error fetching from ISBN API:", error.message);
        // Check if it's a network error or error from the API itself
        if (error.response) {
            console.error("ISBN API Response Error Data:", error.response.data);
            console.error("ISBN API Response Error Status:", error.response.status);
        }
        throw new Error("Network or API error when fetching book info by ISBN.");
    }
}

module.exports = { fetchBookInfoByIsbn }; 