---
id: rezagos-y-operador-de-rezago
titulo: Rezagos y operador de rezago
titulo_en: Lags and the backshift operator
alias:
  - operador de retardo
  - operador B
  - backshift
  - lag operator
modulo: 11
submodulo: '11.1'
orden: 12
nivel: basico
prerrequisitos:
  - serie-temporal
etiquetas:
  - notación
  - rezagos
  - polinomios
  - operadores
resumen: >
  Un rezago es el valor de la serie k periodos antes. El operador de rezago B lo escribe como B^k y_t = y_{t-k} y permite
  expresar diferencias y modelos ARMA como polinomios en B.
formula: 'B^k y_t = y_{t-k},\qquad \phi(B) = 1 - \phi_1 B - \cdots - \phi_p B^p'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: rezagos
    k: 3
referencias:
  - clave: shumway-stoffer
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Para pronosticar las ventas de mañana se suelen usar las de hoy, las de ayer y las del mismo día de la semana pasada. Esas columnas desplazadas de la misma serie son los **rezagos**: el rezago 1 es el valor de un periodo antes, el rezago 7 el de siete periodos antes. En una tabla, cada rezago es una copia de la columna de la serie corrida hacia abajo, con huecos al principio.

Escribir $y_{t-1}$, $y_{t-2}$, $y_{t-12}$ una y otra vez se vuelve pesado cuando los modelos crecen, y por eso se usa una notación compacta: el **operador de rezago** $B$, que al aplicarse a la serie la desplaza un periodo. Con él, una diferencia es $(1 - B)$ y un modelo autorregresivo completo cabe en un polinomio. Lo útil es que esos polinomios se pueden multiplicar, factorizar y buscarles raíces como cualquier otro, y de esas raíces dependen propiedades como la estacionariedad.

## Definición

:::definicion[Operador de rezago]
El **operador de rezago** $B$ actúa sobre una serie así:

$$
B\,y_t = y_{t-1}, \qquad B^k y_t = y_{t-k}.
$$

Es lineal, $B(a y_t + b x_t) = a\,y_{t-1} + b\,x_{t-1}$, y deja fijas las constantes, $B c = c$. Un **polinomio de rezagos** es $\phi(B) = 1 - \phi_1 B - \cdots - \phi_p B^p$, y aplicado a la serie da $\phi(B)\,y_t = y_t - \phi_1 y_{t-1} - \cdots - \phi_p y_{t-p}$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: valor de la serie en el momento $t$; $y_{t-k}$: su rezago $k$.
- $B$: operador de rezago; $B^k$: aplicado $k$ veces.
- $a$, $b$, $c$: constantes; $x_t$: otra serie.
- $\phi(B)$: polinomio de rezagos con coeficientes $\phi_1, \dots, \phi_p$; $p$: su grado.
:::

## Cómo usar la visualización

La tabla muestra la serie y sus columnas rezagadas $y_{t-1}$, $y_{t-2}$ y $y_{t-k}$, con $k$ elegido en el control; las celdas sin dato son los rezagos que no existen al principio. Al reproducir, una fila resaltada recorre la tabla, el encabezado escribe los rezagos de esa fila y la gráfica marca el valor actual y los valores que forman sus rezagos. En las figuras con un polinomio en $B$, una columna más aplica ese polinomio en cada fila.

Experimentos sugeridos: subir $k$ y contar cuántas filas quedan completas; poner $k = 12$ en la lluvia mensual y comparar cada mes con el mismo mes del año anterior.

## Ejemplo

La serie mensual de lluvias en milímetros es $(40, 35, 60, 80, 75)$.

1. Rezago 1: $B y = (\,\cdot\,, 40, 35, 60, 80)$, sin valor en el primer mes.
2. Rezago 2: $B^2 y = (\,\cdot\,, \cdot\,, 40, 35, 60)$.
3. Con $\phi(B) = 1 - 0.5B$, en el cuarto mes: $\phi(B)\,y_4 = 80 - 0.5 \times 60 = 50$.
4. El producto $(1 - B)(1 - 0.5B) = 1 - 1.5B + 0.5B^2$ aplicado en el quinto mes da $75 - 1.5 \times 80 + 0.5 \times 60 = -15$.

:::figura[La lluvia de cinco meses con el polinomio 1 - 0.5B: en el cuarto mes da 80 - 0.5 × 60 = 50, y en el primer mes no se puede calcular porque falta el rezago.]{componente="TimeSeriesDecomposer"}
```yaml
modo: rezagos
datos: [40, 35, 60, 80, 75]
k: 2
polinomio: [0.5]
```
:::

:::figura[El producto 1 - 1.5B + 0.5B² aplicado a la misma lluvia: en el quinto mes da -15, y los dos primeros meses quedan sin valor.]{componente="TimeSeriesDecomposer"}
```yaml
modo: rezagos
datos: [40, 35, 60, 80, 75]
k: 2
polinomio: [1.5, -0.5]
```
:::

## Propiedades

- **Las potencias se suman.** $B^j B^k = B^{j+k}$.
- **Diferencia como polinomio.** $\nabla = 1 - B$ y $\nabla^d = (1 - B)^d$.
- **Inversión.** Si $|\phi| < 1$, $(1 - \phi B)^{-1} = 1 + \phi B + \phi^2 B^2 + \cdots$, lo que permite escribir un AR(1) como un promedio móvil infinito.

## Errores comunes

- **Confundir $B^2 y_t$ con $(B y_t)^2$.** $B^2 y_t = y_{t-2}$, no $y_{t-1}^2$.
- **Aplicar $B$ a una constante como si cambiara.** $B c = c$, porque una constante vale lo mismo en todos los periodos.
- **Olvidar que los primeros rezagos no existen.** Al construir variables rezagadas se pierden las primeras filas.

:::figura[Dos años de lluvia mensual con el rezago 12: solo los doce meses del segundo año tienen su valor del año anterior; las primeras doce filas quedan sin dato.]{componente="TimeSeriesDecomposer"}
```yaml
modo: rezagos
k: 12
```
:::

## Conexiones

Es la base de la notación de la [[diferenciacion]] y la [[diferenciacion-estacional]], de la [[autocovarianza]] en el rezago $h$ y de los modelos AR y MA, cuyas propiedades dependen de las raíces de sus polinomios.

## Formulario

:::formula[Operador de rezago]
$$
B^k y_t = y_{t-k}
$$

- $B$: operador de rezago; $k$: número de periodos hacia atrás.
:::

:::formula[Polinomio de rezagos]
$$
\phi(B)\,y_t = y_t - \phi_1 y_{t-1} - \cdots - \phi_p y_{t-p}
$$

- $\phi_1, \dots, \phi_p$: coeficientes; $p$: grado del polinomio.
:::

:::formula[Inversión de un factor de primer grado]
$$
(1 - \phi B)^{-1} = \sum_{j=0}^{\infty} \phi^j B^j, \quad |\phi| < 1
$$

- $\phi$: coeficiente con valor absoluto menor que 1.
:::
