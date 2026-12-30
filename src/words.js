// Word packs. The key is the category the imposter may see as a hint.
(function (root) {
  'use strict';
  const list = (s) => s.split(',').map((w) => w.trim());
  const WORDS = {
    Food: list('Pizza, Momo, Burger, Ice cream, Noodles, Popcorn, Pancake, Sushi, Chocolate, Sandwich, Biryani, Taco, Omelette, Honey, Cheese, Soup, Samosa, French fries, Birthday cake, Watermelon, Mango, Coconut, Peanut butter, Coffee, Lemonade'),
    Animals: list('Elephant, Penguin, Tiger, Giraffe, Dolphin, Monkey, Snake, Kangaroo, Owl, Crocodile, Rabbit, Shark, Butterfly, Camel, Panda, Peacock, Octopus, Turtle, Bat, Horse, Spider, Goat, Parrot, Bear, Frog'),
    Places: list('Airport, Beach, Hospital, School, Cinema, Museum, Zoo, Library, Restaurant, Temple, Gym, Hotel, Supermarket, Desert, Island, Mountain, Prison, Castle, Farm, Train station, Swimming pool, Wedding hall, Space station, Barber shop, Playground'),
    Things: list('Umbrella, Mirror, Toothbrush, Pillow, Candle, Ladder, Backpack, Sunglasses, Clock, Scissors, Balloon, Camera, Key, Guitar, Television, Fridge, Bicycle, Lipstick, Blanket, Hammer, Wallet, Headphones, Soap, Lamp, Passport'),
    Jobs: list('Doctor, Pilot, Chef, Teacher, Police officer, Firefighter, Farmer, Dentist, Photographer, Astronaut, Magician, Barber, Lawyer, Actor, Plumber, Judge, Taxi driver, Clown, Soldier, Waiter, Singer, Spy, Lifeguard, Tailor, Journalist'),
    Sports: list('Football, Cricket, Basketball, Tennis, Swimming, Boxing, Chess, Golf, Volleyball, Badminton, Surfing, Skiing, Bowling, Archery, Karate, Table tennis, Rugby, Ice hockey, Gymnastics, Skateboarding, Marathon, Wrestling, Rock climbing, Fishing, Yoga'),
    Life: list('Birthday, Wedding, Exam, First date, Holiday, Haircut, Traffic jam, Job interview, Sleepover, Power cut, Picnic, Snowfall, Hangover, Nightmare, Road trip, Selfie, Homework, Moving house, Shopping, Monday, Sunburn, Karaoke, Concert, Camping, Lost phone'),
  };
  root.ImposterWords = WORDS;
  if (typeof module === 'object' && module.exports) module.exports = WORDS;
})(typeof window !== 'undefined' ? window : globalThis);
