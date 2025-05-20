#ifndef MANUAL_HPP
#define MANUAL_HPP

#include <iostream>
#include <vector>
#include <memory>
#include <string>
#include <fstream>
#include <sstream>
using namespace std;

#define wall cout << "------------------------" << endl

const char COMMA_SEPARATOR = ',';

enum Weekday {
    saturday,
    sunday,
    monday,
    tuesday,
    wednesday,
    thursday,
    friday
};

#endif