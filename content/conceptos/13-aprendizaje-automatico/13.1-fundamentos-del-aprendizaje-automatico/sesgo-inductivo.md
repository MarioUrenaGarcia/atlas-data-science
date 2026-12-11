---
id: sesgo-inductivo
titulo: Sesgo inductivo
titulo_en: Inductive bias
alias:
  - sesgo de aprendizaje
  - supuestos del modelo
modulo: 13
submodulo: '13.1'
orden: 16
nivel: intermedio
prerrequisitos:
  - capacidad-de-un-modelo
relaciones:
  - tipo: relacionado
    id: teorema-de-no-hay-almuerzo-gratis
etiquetas:
  - supuestos
  - extrapolación
  - vecinos más cercanos
  - árboles
  - polinomios
resumen: >
  Conjunto de supuestos que un algoritmo usa para predecir casos que no vio. Sin esos supuestos, los
  datos observados no dirían nada sobre los nuevos; con supuestos distintos, se obtienen predicciones distintas.
formula: '\hat f_A(x_{\text{nuevo}}) \ne \hat f_B(x_{\text{nuevo}}) \quad \text{aunque} \quad \hat R_n(\hat f_A) \approx \hat R_n(\hat f_B)'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: sesgo-inductivo
    objetivo: seno
    modelos: [lineal, polinomio, vecinos, arbol]
    valores:
      margen: 0.2
      ruido: 0.2
    casos:
      - nombre: 'Demanda fuera de temporada'
        descripcion: 'Con datos solo del centro del año, los cuatro modelos coinciden donde hay datos y divergen en los extremos, cada uno según sus supuestos.'
        valores: {margen: 0.2, ruido: 0.2}
      - nombre: 'Sin huecos'
        descripcion: 'Si los datos cubren todo el intervalo, los modelos flexibles casi coinciden y las diferencias se reducen a la forma de sus curvas.'
        valores: {margen: 0, ruido: 0.2}
      - nombre: 'Franjas anchas'
        descripcion: 'Con 35 % sin datos en cada extremo, la mayor parte de la predicción depende solo de los supuestos de cada modelo.'
        valores: {margen: 0.35, ruido: 0.2}
referencias:
  - clave: murphy
  - clave: goodfellow
  - clave: hastie-esl
publicado: true
---

## Intuición

Una tienda tiene datos de ventas solo de los meses de primavera y quiere predecir las de invierno. Los datos no dicen nada sobre invierno: cualquier valor sería compatible con ellos. Para predecir, el algoritmo tiene que suponer algo. Una regresión lineal supone que la tendencia sigue igual; un método de vecinos supone que el futuro se parece al dato más cercano; un árbol supone que la respuesta es constante por tramos. Esos supuestos son el sesgo inductivo.

El nombre no es peyorativo. Sin algún sesgo inductivo, aprender sería imposible: de un número finito de ejemplos no se puede deducir ninguna regla sin suponer cómo se comporta el proceso fuera de ellos. La pregunta útil no es si un algoritmo tiene sesgo inductivo, sino si sus supuestos se parecen al proceso real.

Los supuestos se notan poco donde hay muchos datos, porque ahí casi cualquier método razonable predice lo mismo, y se notan mucho donde no los hay, en huecos y fuera del rango observado.

## Definición

:::definicion[Sesgo inductivo]
El **sesgo inductivo** de un algoritmo de aprendizaje es el conjunto de supuestos, explícitos o implícitos, que determinan qué regla elige entre todas las que son compatibles con los datos. Se manifiesta en la familia de hipótesis $\mathcal{H}$, que excluye ciertas reglas, y en las preferencias dentro de ella, como la penalización o el procedimiento de búsqueda.
:::

Ejemplos de sesgos inductivos:

- **Recta:** la salida cambia a ritmo constante con la entrada, también fuera de los datos.
- **Polinomio de grado $d$:** la relación es suave y tiene a lo más $d - 1$ máximos y mínimos locales y a lo más $d - 2$ puntos de inflexión.
- **$k$ vecinos más cercanos:** casos parecidos tienen salidas parecidas; fuera de los datos, se repite el valor más cercano.
- **Árbol de decisión:** la salida es constante por regiones definidas por cortes en las variables.

:::nota[Qué representa cada elemento]
- Franjas grises = periodos sin datos, como el invierno de la tienda.
- Cada curva = la predicción de un algoritmo con supuestos distintos.
- Error dentro y fuera = qué tan bien predice cada uno donde hubo datos y donde no.
:::

:::nota[Qué hace cada parámetro]
- **$a$, franja sin datos:** el ancho de los extremos sin observaciones. Si aumenta, más predicción depende solo de los supuestos y las curvas divergen más.
- **$\sigma$, ruido:** si aumenta, los modelos flexibles reaccionan más al azar de cada punto y también divergen dentro de los datos.
- **Número de puntos:** crece con la reproducción. Los modelos paramétricos mantienen su tamaño; los vecinos guardan todos los puntos.
:::

:::nota[Qué significa cada símbolo]
- $\hat f_A$, $\hat f_B$: reglas aprendidas por dos algoritmos con los mismos datos.
- $x_{\text{nuevo}}$: entrada fuera de los datos; $\hat R_n$: error de entrenamiento; $\mathcal{H}$: familia de hipótesis.
:::

## Cómo usar la visualización

Los datos se generan solo en la franja central; las zonas grises de los extremos no tienen datos. Cuatro algoritmos se ajustan a los mismos puntos: una recta, un polinomio de grado 5, tres vecinos más cercanos y un árbol de profundidad 3. La reproducción agrega puntos de uno en uno. El panel da, para cada algoritmo, el error dentro y fuera de los datos y cuántos parámetros usa.

Observa que dentro de la franja central las curvas casi coinciden. Mira los extremos: la recta sigue su pendiente, el polinomio se dispara y los vecinos y el árbol se quedan planos. Ensancha la franja sin datos y compara los errores fuera.

## Ejemplo

Se tienen tres meses de ventas, en miles: $(1, 2)$, $(2, 4)$ y $(3, 5)$. Se predice el mes 5, fuera de los datos, con cuatro algoritmos.

1. Recta de mínimos cuadrados: pendiente $1.5$ y ordenada $0.667$; en $x = 5$ predice $0.667 + 7.5 \approx 8.17$.
2. Un vecino más cercano: el mes más cercano a 5 es el 3, así que predice 5.
3. Dos vecinos: promedia los meses 3 y 2, $(5 + 4)/2 = 4.5$.
4. Parábola por los tres puntos: $y = -0.5x^2 + 3.5x - 1$, que en $x = 5$ vale $-12.5 + 17.5 - 1 = 4$.
5. Los cuatro explican bien los tres meses, y las predicciones para el mes 5 van de 4 a 8.17. Los datos no deciden entre ellas; deciden los supuestos.

:::figura[Sin huecos: con datos en todo el intervalo, las tres curvas flexibles se parecen y sus diferencias se reducen a la forma, suave o escalonada; la recta sigue lejos, porque su sesgo no depende de los huecos.]{componente="BiasVarianceViz"}
```yaml
modo: sesgo-inductivo
objetivo: seno
modelos: [lineal, polinomio, vecinos, arbol]
valores:
  margen: 0
  ruido: 0.2
```
:::

## Propiedades

- **Indispensable:** sin supuestos sobre el proceso, ningún conjunto finito de datos determina las salidas de casos nuevos.
- **Se nota fuera de los datos:** las diferencias entre algoritmos crecen en huecos y extrapolaciones.
- **Bueno si coincide con el proceso:** un sesgo correcto permite aprender con pocos datos; uno equivocado produce error que más datos en la misma región no corrigen.
- **Implícito en el procedimiento:** también el método de búsqueda introduce preferencias, como el descenso de gradiente que, desde cero, llega a soluciones de norma pequeña.
- **Compromiso con la flexibilidad:** sesgos fuertes reducen la varianza; sesgos débiles exigen más datos.

:::figura[Proceso escalonado: con datos de un escalón, el árbol y los vecinos lo representan bien porque suponen saltos, mientras la recta y el polinomio lo suavizan.]{componente="BiasVarianceViz"}
```yaml
modo: sesgo-inductivo
objetivo: escalon
modelos: [lineal, polinomio, vecinos, arbol]
valores:
  margen: 0.1
  ruido: 0.15
```
:::

## Errores comunes

- **Creer que un buen algoritmo no tiene supuestos.** Todos los tienen; los mejores tienen los adecuados al problema.
- **Confundir sesgo inductivo con sesgo estadístico.** El sesgo inductivo es un supuesto del método; el sesgo estadístico es la diferencia entre la predicción promedio y la verdadera.
- **Extrapolar sin pensar en los supuestos.** Fuera de los datos, la predicción refleja más al algoritmo que al proceso.
- **Elegir algoritmo solo por el error de entrenamiento.** Varios pueden empatar en los datos y diferir mucho en lo que importa.

:::figura[Franjas anchas: con 35 % sin datos en cada extremo, los errores fuera de los datos de los cuatro algoritmos difieren mucho entre sí, y el polinomio suele ser el peor.]{componente="BiasVarianceViz"}
```yaml
modo: sesgo-inductivo
objetivo: seno
modelos: [lineal, polinomio, vecinos, arbol]
valores:
  margen: 0.35
  ruido: 0.2
```
:::

## Conexiones

Determina cómo se usa la [[capacidad-de-un-modelo]] y es la razón de fondo del [[teorema-de-no-hay-almuerzo-gratis]]: ningún sesgo es mejor en todos los problemas. La preferencia por lo simple de la [[navaja-de-occam-en-aprendizaje-automatico|navaja de Occam]] y la suavidad que usa el [[aprendizaje-semisupervisado]] son sesgos inductivos. La diferencia entre modelos que fijan su forma y modelos que crecen con los datos es la de los [[modelos-parametricos-y-no-parametricos]].

## Formulario

:::formula[Mismo ajuste, predicciones distintas]
$$
\hat R_n(\hat f_A) \approx \hat R_n(\hat f_B), \qquad \hat f_A(x_{\text{nuevo}}) \ne \hat f_B(x_{\text{nuevo}})
$$

- $\hat f_A$, $\hat f_B$: reglas de dos algoritmos; $\hat R_n$: error de entrenamiento; $x_{\text{nuevo}}$: entrada fuera de los datos.
:::

:::formula[k vecinos en regresión]
$$
\hat f(x) = \frac{1}{k}\sum_{i \in N_k(x)} y_i
$$

- $N_k(x)$: los $k$ datos más cercanos a $x$; $y_i$: sus salidas; $k$: número de vecinos.
:::

:::formula[Árbol de regresión]
$$
\hat f(x) = \sum_{m=1}^{M} c_m \mathbf{1}\{x \in R_m\}
$$

- $R_m$: regiones definidas por los cortes; $c_m$: promedio de las salidas en $R_m$; $M$: número de hojas.
:::

:::formula[Parábola por tres puntos]
$$
y = ax^2 + bx + c \text{ con } a = \frac{\Delta^2 y}{2}
$$

- $\Delta^2 y$: segunda diferencia de los valores en entradas equiespaciadas de paso 1; $b$ y $c$ salen de dos de los puntos.
:::
