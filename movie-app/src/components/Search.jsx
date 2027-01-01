const Search = ({searchTerm , setSearchTerm}) => {
  return (
     <div className='relative flex w-full items-center'>
        <img src="/search.svg" alt="" className="pointer-events-none absolute left-3 size-4" />
        <input 
            type="search" 
            aria-label="Search movies"
            placeholder='Search movies'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted"
        />
     </div>
  )
}

export default Search
