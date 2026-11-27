import {ingredients} from './ingredients.mjs?v=1.0.3';
import {createCatalog} from './validate.mjs?v=1.0.3';
import collection0 from './collections/american.mjs?v=1.0.3';
import collection1 from './collections/mexican.mjs?v=1.0.3';
import collection2 from './collections/asian-inspired.mjs?v=1.0.3';
import collection3 from './collections/italian.mjs?v=1.0.3';
import collection4 from './collections/mediterranean.mjs?v=1.0.3';

// Register new collection modules here. No changes to the matcher are needed.
export const catalog = createCatalog(ingredients, [collection0, collection1, collection2, collection3, collection4]);
