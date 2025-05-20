#include "system.hpp"

System::System(string addr) : logged_in_user(nullptr) {
    fstream file(addr);
    string line;
    getline(file, line);
    while(getline(file, line)) {
        istringstream iss(line);
        string day, month, year;
        getline(iss, day, COMMA_SEPARATOR);
        getline(iss, month, COMMA_SEPARATOR);
        getline(iss, year);
        holidays.push_back(Date(stoi(day), stoi(month), stoi(year)));
    }
}