---
id: procesos-de-ramificacion-de-galton-watson
titulo: Procesos de ramificación de Galton-Watson
titulo_en: Galton-Watson branching processes
alias:
  - proceso de Galton-Watson
  - proceso de ramificación
  - branching process
modulo: 10
submodulo: '10.4'
orden: 16
nivel: intermedio
prerrequisitos:
  - funcion-generadora-de-probabilidad
  - estados-absorbentes
etiquetas:
  - ramificación
  - extinción
  - función generadora
  - epidemias
resumen: >
  Población en la que cada individuo de una generación tiene un número aleatorio de hijos, independiente
  de los demás; se extingue con probabilidad 1 si la media de hijos es a lo sumo 1.
formula: 'Z_{n+1} = \sum_{i=1}^{Z_n} \xi_{n,i}, \qquad \mathbb{E}[Z_n] = m^n, \qquad q = \min\{s \in [0, 1] : G(s) = s\}'
visualizacion:
  componente: GaltonWatson
  parametros:
    modo: arbol
    ley: poisson
    media: 1.5
    generaciones: 12
    semilla: 1
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
  - clave: durrett
publicado: true
---

## Intuición

Un brote infeccioso empieza con una persona. Cada infectado contagia a un número aleatorio de personas antes de recuperarse, con media $m$, y los contagios de distintas personas son independientes. Las personas contagiadas por la primera forman la generación 1, las que ellas contagian forman la generación 2, y así sucesivamente.

El proceso de Galton-Watson cuenta el tamaño de cada generación. Nació en el siglo XIX para responder por qué muchos apellidos desaparecen: cada hombre transmite el apellido a un número aleatorio de hijos varones. Hoy describe epidemias, publicaciones que se comparten en redes, reacciones nucleares en cadena y la división de células.

El resultado central es sorprendente. Si cada individuo tiene en promedio menos de un hijo, la población se extingue, como se esperaría. Si tiene exactamente uno en promedio, también se extingue con probabilidad 1, aunque el tamaño esperado se mantenga constante. Y si tiene más de uno, la población puede crecer sin límite, pero aun así se extingue con probabilidad positiva: muchas familias desaparecen en las primeras generaciones por mala suerte, antes de despegar.

## Definición

:::definicion[Proceso de Galton-Watson]
Sea $\xi$ una variable con valores en $\{0, 1, 2, \dots\}$, media $m = \mathbb{E}[\xi]$ y función generadora $G(s) = \mathbb{E}[s^{\xi}]$. Con $Z_0 = 1$, el proceso de Galton-Watson es
$$
Z_{n+1} = \sum_{i=1}^{Z_n} \xi_{n,i},
$$
donde las $\xi_{n,i}$ son independientes y con la misma ley que $\xi$. El estado 0 es absorbente.
:::

:::teorema[Probabilidad de extinción]
Sea $q = P(Z_n = 0 \text{ para algún } n)$. Entonces $q$ es la menor raíz en $[0, 1]$ de $G(s) = s$, y $s_n = P(Z_n = 0)$ cumple $s_{n+1} = G(s_n)$ con $s_0 = 0$. Si $P(\xi = 1) < 1$:
- $m \le 1$ implica $q = 1$ (casos subcrítico y crítico);
- $m > 1$ implica $q < 1$ (caso supercrítico).
:::

:::nota[Qué significa cada símbolo]
- $Z_n$: número de individuos en la generación $n$.
- $\xi_{n,i}$: número de hijos del individuo $i$ de la generación $n$.
- $\xi$: variable con la ley común del número de hijos.
- $m$: número medio de hijos.
- $G(s)$: función generadora de probabilidad del número de hijos.
- $s$: argumento de la función generadora, entre 0 y 1.
- $q$: probabilidad de extinción final.
- $s_n$: probabilidad de haberse extinguido a más tardar en la generación $n$.
:::

## Cómo usar la visualización

El árbol genealógico crece generación por generación a partir de un individuo; cada punto es un individuo unido a su padre. Las barras de abajo comparan el tamaño de cada generación con su media $m^n$. El panel indica la probabilidad de extinción de la ley elegida y el destino de esta familia.

Los controles eligen la ley del número de hijos y su media.

Experimentos sugeridos:

- Con media 1.5, genera nuevas semillas y observa que cerca de 4 de cada 10 familias se extinguen en las primeras generaciones.
- Baja la media a 0.8 y verifica que todas las familias se extinguen pronto.
- Fija la media en 1 y observa familias que sobreviven varias generaciones con tamaño muy variable antes de extinguirse.

## Ejemplo

En un brote, cada infectado contagia a un número $\text{Poisson}(1.5)$ de personas.

1. Tamaño esperado: $\mathbb{E}[Z_n] = 1.5^n$; en la generación 10, $1.5^{10} = 57.7$.
2. Función generadora: $G(s) = e^{1.5(s - 1)}$.
3. Iteración: $s_1 = G(0) = e^{-1.5} = 0.223$, $s_2 = G(0.223) = 0.312$, $s_3 = 0.356$, $s_4 = 0.381$.
4. Límite: la menor raíz de $e^{1.5(s - 1)} = s$ es $q = 0.417$. El 42 % de los brotes iniciados por una persona se apagan solos.
5. Si el brote empieza con 3 personas independientes, se extingue solo si se extinguen las tres familias: $q^3 = 0.073$.

:::figura[El ejemplo del brote: la iteración s_(n+1) = G(s_n) sube hacia q = 0.417 y la fracción de familias simuladas ya extintas sigue la misma sucesión.]{componente="GaltonWatson"}
```yaml
modo: extincion
ley: poisson
media: 1.5
generaciones: 15
familias: 2000
```
:::

## Propiedades

- **Media y varianza.** $\mathbb{E}[Z_n] = m^n$ y, si $m \ne 1$, $\operatorname{Var}(Z_n) = \sigma^2 m^{n-1}\frac{m^n - 1}{m - 1}$; si $m = 1$, $\operatorname{Var}(Z_n) = n\sigma^2$.
- **Generadora de $Z_n$.** Es la composición $G_n = G \circ G \circ \cdots \circ G$ ($n$ veces).
- **Extinción con varios fundadores.** Con $Z_0 = k$, la probabilidad de extinción es $q^k$.
- **Toda la ley importa.** Dos leyes con la misma media pueden tener probabilidades de extinción muy distintas; más varianza implica, en general, más extinción.
- **Martingala.** $Z_n/m^n$ es una martingala y converge casi seguramente a un límite $W$.

:::figura[Propiedad de toda la ley: con la misma media 1.5, una ley geométrica de hijos tiene probabilidad de extinción 2/3, contra 0.417 de la Poisson.]{componente="GaltonWatson"}
```yaml
modo: extincion
ley: geometrica
media: 1.5
generaciones: 20
familias: 2000
```
:::

:::figura[Propiedad del caso crítico: con media exactamente 1, la probabilidad de haberse extinguido sube lentamente (0.84 en la generación 10, 0.95 en la 40) pero tiende a 1.]{componente="GaltonWatson"}
```yaml
modo: extincion
ley: poisson
media: 1
generaciones: 40
familias: 2000
```
:::

## Errores comunes

- **Pensar que $m > 1$ garantiza supervivencia.** Incluso con media mayor que 1, una fracción $q$ de las familias se extingue, casi siempre en las primeras generaciones.
- **Concluir que $\mathbb{E}[Z_n] = 1$ significa estabilidad.** En el caso crítico la media es constante, pero la población se extingue con probabilidad 1; la media se sostiene por las pocas familias que crecen mucho.
- **Tomar la raíz 1 en lugar de la menor.** $s = 1$ siempre resuelve $G(s) = s$; la probabilidad de extinción es la menor raíz.

:::figura[Error común: media mayor que 1 garantiza supervivencia. Una colonia de bacterias en la que cada célula se divide en dos con probabilidad 0.75 o muere (media 1.5) se extingue con probabilidad 1/3.]{componente="GaltonWatson"}
```yaml
modo: arbol
ley: cero-o-dos
media: 1.5
generaciones: 10
semilla: 3
```
:::

## Conexiones

Usa la [[funcion-generadora-de-probabilidad]] para obtener la extinción como punto fijo, y el 0 es uno de los [[estados-absorbentes]] de una cadena de Markov. Sus racimos describen los [[procesos-de-hawkes]], y $Z_n/m^n$ es una [[martingala]] que converge por el [[teorema-de-convergencia-de-martingalas]]. El número medio de hijos juega el papel del número reproductivo en epidemias, y la extinción se calcula iterando $G$ hasta su punto fijo.

## Formulario

:::formula[Recurrencia de generaciones]
$$
Z_{n+1} = \sum_{i=1}^{Z_n}\xi_{n,i}, \qquad Z_0 = 1
$$

- $Z_n$: tamaño de la generación $n$.
- $\xi_{n,i}$: hijos del individuo $i$ de la generación $n$.
- $i$: índice del individuo.
:::

:::formula[Media y varianza]
$$
\mathbb{E}[Z_n] = m^n, \qquad \operatorname{Var}(Z_n) = \sigma^2 m^{n-1}\frac{m^n - 1}{m - 1}\ (m \ne 1)
$$

- $Z_n$: tamaño de la generación $n$.
- $m$: media del número de hijos.
- $\sigma^2$: varianza del número de hijos.
- $n$: generación.
:::

:::formula[Función generadora]
$$
G(s) = \mathbb{E}[s^{\xi}] = \sum_{k \ge 0} p_k s^k, \qquad G_n = G \circ \cdots \circ G
$$

- $G$: función generadora de probabilidad del número de hijos $\xi$.
- $s$: argumento entre 0 y 1.
- $p_k$: probabilidad de tener $k$ hijos.
- $G_n$: función generadora de $Z_n$, la composición $\circ$ de $G$ consigo misma $n$ veces.
:::

:::formula[Extinción]
$$
s_{n+1} = G(s_n),\ s_0 = 0, \qquad q = \lim_{n \to \infty} s_n = \min\{s \in [0, 1] : G(s) = s\}
$$

- $s_n$: probabilidad de extinción a más tardar en la generación $n$.
- $G$: función generadora del número de hijos.
- $q$: probabilidad de extinción final.
- $s$: punto de $[0, 1]$.
:::

:::formula[Varios fundadores]
$$
P(\text{extinción} \mid Z_0 = k) = q^k
$$

- $Z_0$: tamaño inicial.
- $k$: número de individuos iniciales.
- $q$: probabilidad de extinción de una familia.
:::
