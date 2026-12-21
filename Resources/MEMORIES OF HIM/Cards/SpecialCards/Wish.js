class CardWish extends BCard {
    // A card which is able to grant a single wish.
    // It is earned by interacting with a deity (possibly magma dragon?)
    // It has many specialized uses. 
    // it can be used to destroy Soul Render;
    // it can resurrect a dead pet;
    // it is automatically used if you are about to die from something.
    
    constructor(parent, position) {
        super("a wish", parent, position);
        // TODO ART: wish card
    }
}
customElements.define("b-card-wish", CardWish);