#ifndef MANUAL_HPP
#define MANUAL_HPP

#include <iostream>
#include <vector>
#include <memory>
#include <string>
#include <fstream>
#include <sstream>
#include <stdexcept>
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

enum ReqType {
    POST,
    GET,
    PUT,
    DELETE
};

#endif