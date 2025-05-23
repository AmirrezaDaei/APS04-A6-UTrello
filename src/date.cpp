#include "date.hpp"

Date::Date(int d, int m, int y) {
    day = d;
    month = m;
    year = y;
    time = 0;
}

Date::Date(int d, int m, int y, int h) {
    day = d;
    month = m;
    year = y;
    time = h;
}