---
id: martingala-de-doob
titulo: Martingala de Doob
titulo_en: Doob martingale
alias:
  - martingala de exposición
  - martingala de Lévy
  - proceso de predicciones
modulo: 10
submodulo: '10.6'
orden: 3
nivel: avanzado
prerrequisitos:
  - martingala
etiquetas:
  - martingalas
  - esperanza condicional
  - predicción
  - información
resumen: >
  Sucesión de predicciones E[X | F_n] de una cantidad X fija, actualizadas conforme llega
  información. Siempre es martingala y termina en X cuando la información la revela por completo.
formula: 'M_n = \mathbb{E}[X \mid \mathcal{F}_n], \qquad \mathbb{E}[M_{n+1} \mid \mathcal{F}_n] = M_n'
visualizacion:
  componente: MartingaleLab
  parametros:
    modo: doob
    fuente: baraja
    rojas: 26
    trayectorias: 40
referencias:
  - clave: durrett
  - clave: ross-procesos
publicado: true
---

## Intuición

Se baraja un mazo de 52 cartas, 26 rojas y 26 negras, y se pregunta: ¿la última carta será roja? Antes de voltear ninguna, la probabilidad es $26/52 = 0.5$. Conforme se voltean cartas, la respuesta cambia: si las primeras diez traen solo tres rojas, quedan 23 rojas entre 42 cartas y la probabilidad sube a $23/42 = 0.548$. Al voltear la carta 51 ya se sabe qué carta queda, y la predicción vale 0 o 1.

La sucesión de predicciones es una martingala. La razón es que una buena predicción no puede anticipar su propia corrección: si hoy se supiera que mañana la predicción será mayor, ya se habría subido hoy. Esa idea, que la mejor estimación actual es el promedio de las estimaciones futuras, es la propiedad de la torre de la esperanza condicional.

La construcción sirve para cualquier cantidad: el número total de águilas en 40 volados, el resultado de un partido conforme avanza el marcador, el número de colores necesarios para un grafo aleatorio conforme se revelan sus aristas. En todos los casos la predicción empieza en $\mathbb{E}[X]$ y termina en $X$.

## Definición

:::definicion[Martingala de Doob]
Sea $X$ una variable aleatoria con $\mathbb{E}[|X|] < \infty$ y $(\mathcal{F}_n)$ una filtración. El proceso
$$
M_n = \mathbb{E}[X \mid \mathcal{F}_n]
$$
es una martingala respecto a $(\mathcal{F}_n)$, llamada martingala de Doob de $X$.
:::

La demostración usa la propiedad de la torre: como $\mathcal{F}_n \subseteq \mathcal{F}_{n+1}$,
$$
\mathbb{E}[M_{n+1} \mid \mathcal{F}_n] = \mathbb{E}\big[\mathbb{E}[X \mid \mathcal{F}_{n+1}] \mid \mathcal{F}_n\big] = \mathbb{E}[X \mid \mathcal{F}_n] = M_n.
$$
La integrabilidad sale de la desigualdad de Jensen: $\mathbb{E}[|M_n|] \le \mathbb{E}[|X|]$.

:::nota[Qué significa cada símbolo]
- $X$: cantidad que se quiere predecir, fija desde el inicio pero desconocida.
- $\mathcal{F}_n$: información revelada hasta el paso $n$, por ejemplo las primeras $n$ cartas.
- $M_n$: mejor predicción de $X$ con esa información.
- $\mathbb{E}[X \mid \mathcal{F}_n]$: esperanza condicional de $X$ dada $\mathcal{F}_n$.
- $\mathcal{F}_n \subseteq \mathcal{F}_{n+1}$: la información solo crece.
:::

## Cómo usar la visualización

La gráfica muestra la predicción $M_n$ conforme se revela información: en color, una repetición destacada; en gris, otras repeticiones; en línea discontinua, el promedio de las predicciones y el valor $\mathbb{E}[X]$. Arriba aparecen las cartas o volados ya revelados. El panel muestra la predicción actual, lo observado y, al final, el valor de $X$.

El selector de fuente elige entre la baraja, donde $X$ indica si la última carta es roja, y los volados, donde $X$ es el número total de águilas. Se controlan las cartas rojas, el número de volados, la probabilidad de águila y las repeticiones.

Experimentos sugeridos:

- Con la baraja, observa que todas las predicciones empiezan en 0.5 y terminan en 0 o en 1, mientras su promedio se queda en 0.5.
- Cambia a volados y verifica que las predicciones empiezan en $Np = 20$ y terminan en el número de águilas.
- Baja las cartas rojas a 10 y observa que la fracción de repeticiones que terminan en 1 se acerca a $10/52$.

## Ejemplo

Se lanzan $N = 40$ volados de una moneda con probabilidad de águila $p = 0.3$, como el número de días con lluvia en 40 días de una temporada con probabilidad diaria de 0.3. Sea $X$ el número total de águilas.

1. Predicción inicial: $M_0 = \mathbb{E}[X] = Np = 40 \cdot 0.3 = 12$.
2. Después de $n$ volados con $H_n$ águilas, faltan $N - n$ volados con media $p$ cada uno: $M_n = H_n + (N - n)\,p$.
3. Si en los primeros 10 volados salen 5 águilas: $M_{10} = 5 + 30 \cdot 0.3 = 14$.
4. Martingala: el siguiente volado suma $1 - p = 0.7$ con probabilidad $0.3$ y suma $-p = -0.3$ con probabilidad $0.7$; el cambio esperado es $0.3 \cdot 0.7 - 0.7 \cdot 0.3 = 0$.
5. Al final, $M_{40} = H_{40} = X$.

:::figura[El ejemplo de 40 volados con p = 0.3: todas las predicciones parten de 12 y terminan en el número de águilas de cada repetición; su promedio se queda cerca de 12.]{componente="MartingaleLab"}
```yaml
modo: doob
fuente: volados
volados: 40
p: 0.3
trayectorias: 40
```
:::

## Propiedades

- **Extremos.** $M_0 = \mathbb{E}[X]$ si $\mathcal{F}_0$ no contiene información, y $M_n = X$ cuando $X$ queda determinada por $\mathcal{F}_n$.
- **Varianza creciente.** $\operatorname{Var}(M_n)$ crece con $n$ hasta $\operatorname{Var}(X)$: las predicciones se van dispersando conforme incorporan información.
- **Convergencia.** Toda martingala de Doob converge casi seguramente y en media a $\mathbb{E}[X \mid \mathcal{F}_\infty]$, donde $\mathcal{F}_\infty$ es toda la información.
- **Martingala de exposición.** Si $X = f(Y_1, \dots, Y_N)$ y cambiar una sola $Y_k$ mueve $f$ a lo más $c_k$, los incrementos de la martingala de Doob están acotados por $c_k$. Es el paso que lleva de Azuma-Hoeffding a la desigualdad de McDiarmid.

:::figura[Propiedad de extremos: en la baraja con 26 rojas, todas las predicciones empiezan en 0.5 y en la carta 51 saltan a 0 o a 1.]{componente="MartingaleLab"}
```yaml
modo: doob
fuente: baraja
rojas: 26
trayectorias: 40
```
:::

## Errores comunes

- **Confundir la predicción con la cantidad.** $M_n$ cambia con la información, pero $X$ está fija desde el inicio; la variación de $M_n$ refleja lo que se aprende, no un cambio en $X$.
- **Esperar que las predicciones se muevan siempre hacia el valor final.** Una predicción puede alejarse de $X$ antes de llegar a él: con la baraja, una racha de cartas rojas baja la probabilidad aunque al final la última carta resulte roja.
- **Pensar que más información siempre reduce la dispersión de la predicción.** Es al revés: la incertidumbre sobre $X$ dada $\mathcal{F}_n$ disminuye, pero la varianza de $M_n$ como variable aleatoria aumenta.

:::figura[Error común: las predicciones no avanzan en línea recta hacia X. Con 10 rojas entre 52, muchas predicciones suben y bajan antes de terminar en 0 o en 1.]{componente="MartingaleLab"}
```yaml
modo: doob
fuente: baraja
rojas: 10
trayectorias: 40
```
:::

## Conexiones

Es una [[martingala]] construida con la [[esperanza-condicional]] y la propiedad de la torre de la [[ley-de-la-esperanza-total]]. Con incrementos acotados, la [[desigualdad-de-azuma-hoeffding]] aplicada a ella da la [[desigualdad-de-mcdiarmid]]. Su convergencia es un caso del [[teorema-de-convergencia-de-martingalas]], y las predicciones bayesianas de un parámetro, como las que da el [[teorema-de-bayes]] con datos que llegan uno a uno, forman una martingala de Doob.

## Formulario

:::formula[Martingala de Doob]
$$
M_n = \mathbb{E}[X \mid \mathcal{F}_n]
$$

- $M_n$: predicción de $X$ con la información del paso $n$.
- $X$: cantidad integrable que se predice.
- $\mathcal{F}_n$: información revelada hasta el paso $n$.
:::

:::formula[Propiedad de la torre]
$$
\mathbb{E}\big[\mathbb{E}[X \mid \mathcal{F}_{n+1}] \mid \mathcal{F}_n\big] = \mathbb{E}[X \mid \mathcal{F}_n]
$$

- $X$: cantidad que se predice.
- $\mathcal{F}_n \subseteq \mathcal{F}_{n+1}$: información en dos pasos consecutivos.
- $\mathbb{E}[\cdot \mid \cdot]$: esperanza condicional.
:::

:::formula[Predicción del número de águilas]
$$
M_n = H_n + (N - n)\,p
$$

- $M_n$: predicción del total de águilas después de $n$ volados.
- $H_n$: águilas observadas en los primeros $n$ volados.
- $N$: número total de volados.
- $p$: probabilidad de águila en cada volado.
:::

:::formula[Predicción del color de la última carta]
$$
M_n = \frac{r_n}{52 - n}
$$

- $M_n$: probabilidad de que la última carta sea roja después de ver $n$ cartas.
- $r_n$: cartas rojas que quedan sin voltear.
- $52 - n$: cartas que quedan sin voltear.
:::
