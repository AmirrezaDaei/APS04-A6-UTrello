#include "date.hpp"

Date::Date() {
    day = 1;
    month = 1;
    year = 1404;
    time = 0;
}

Date::Date(unsigned int d, unsigned int m, unsigned int y) {
    day = d;
    month = m;
    year = y;
    time = 0;
}

Date::Date(unsigned int d, unsigned int m, unsigned int y, unsigned int h) {
    day = d;
    month = m;
    year = y;
    if(h < 0 && h > 23)
        throw invalid_argument("Bad Request");
    time = h;
}