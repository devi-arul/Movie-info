import MovieCard from "../Components/MovieCard";
import {useState,useEffect} from "react"
import {searchMovies, getPopularMovies} from "../services/api"
import '../css/Home.css'

function Home () {

    const [searchQuery,setSearchQuery]= useState("");
    const [movies, setMovies] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadPopularMovies = async () => {
        setLoading(true);
        setError(null);
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
            setLoading(false);
            setError('You appear to be offline. Please check your internet connection.');
            return;
        }
        try {
            const popularMovies = await getPopularMovies();
            setMovies(popularMovies);
        } catch (err) {
            console.error(err);
            setError(err?.message || 'Failed to load movies');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPopularMovies();
    }, []);


    const handleSearch = async (e)=>{
        e.preventDefault();
        if(!searchQuery.trim()) return;
        if(loading) return;
        
        setLoading(true);

        try{
            const searchResults = await searchMovies(searchQuery);
            setMovies(searchResults);
            setError(null);
        } 
        catch(err){
            console.error(err);
            setError(err?.message || "Failed to search movies");
        }
        finally{
            setLoading(false);
        }

    };

    return (
    <div className="home">
        <form onSubmit={handleSearch} className="search-form">
            <input 
            type="text" 
            placeholder="Search for movies" 
            className="search-input" 
            value={searchQuery}
            onChange={(e)=>setSearchQuery(e.target.value)}
            />
            <button type="submit" className="search-button">Search</button>
        </form>

        {error && (
            <div className="error-message">
                {error}
                <button className="search-button" onClick={loadPopularMovies} disabled={loading}>
                    Retry
                </button>
            </div>
        )}

        {loading ? (
            <div className="loading">
                Loading 
            </div>
        ) : (
            <div className="movies-grid">
            {movies.map(
                (movie)=> 
            (
                <MovieCard movie={movie} key={movie.id}/>
            )
            )}
        </div>
        )}

       
    </div>
    );
}

export default Home;