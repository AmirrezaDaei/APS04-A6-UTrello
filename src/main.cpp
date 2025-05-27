#include "manual.hpp"
#include "system.hpp"

int main(int argc, char* argv[]) {
    unique_ptr<System> UTrello = make_unique<System>(argv[1]);
    UTrello->run();
    return 0;
}
