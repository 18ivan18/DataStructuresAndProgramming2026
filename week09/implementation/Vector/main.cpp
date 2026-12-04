#include "Vector.h"
#include <iostream>

int main()
{
	Vector<double> v({1.1, 2.2, 3.3, 4.4});

	for (int i = 0; i < v.size(); i++)
	{
		std::cout << v[i] << " ";
	}
	std::cout << std::endl;

	for (Vector<double>::Iterator it = v.begin(); it != v.end(); ++it)
	{
		std::cout << *it << " ";
	}
	std::cout << std::endl;

	for (const double &x : v)
	{
		std::cout << x << " ";
	}
	std::cout << std::endl;

	Vector<double> copy(v);
	copy[0] = 9.9;
	std::cout << "copy[0]: " << copy[0] << ", v[0]: " << v[0] << std::endl;

	std::cout << "end - begin: " << (v.end() - v.begin()) << std::endl;
}