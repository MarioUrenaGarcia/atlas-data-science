---
id: curva-de-potencia
titulo: Curva de potencia
titulo_en: Power curve
alias:
  - función de potencia
  - curva característica de operación
modulo: 6
submodulo: '6.4'
orden: 7
nivel: intermedio
prerrequisitos:
  - potencia-estadistica
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - potencia
  - diseño de estudios
resumen: >
  Muestra la probabilidad de rechazar la hipótesis nula para cada valor verdadero del parámetro. Vale alfa en
  la nula y sube hacia 1 al crecer el efecto, tanto más rápido cuanto mayor es la muestra.
formula: '\pi(\delta) = 1 - \Phi\big(z_{1-\alpha/2} - \delta\sqrt{n}\big) + \Phi\big(-z_{1-\alpha/2} - \delta\sqrt{n}\big)'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: curva-potencia
    n: 16
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: montgomery-doe
publicado: true
---

## Intuición

La potencia no es un solo número: depende de qué tan grande sea el efecto real. Contra un efecto enorme cualquier prueba acierta; contra uno minúsculo casi ninguna. La **curva de potencia** dibuja esa dependencia completa: en el eje horizontal el efecto verdadero y en el vertical la probabilidad de rechazar $H_0$.

La curva resume la calidad de una prueba de un vistazo. En el efecto cero toca el nivel $\alpha$ (rechazar ahí es un error tipo I). Al alejarse del cero sube; una curva que sube abruptamente distingue bien efectos pequeños. Duplicar la muestra no duplica la potencia, pero estrecha la curva: los mismos niveles de potencia se alcanzan con efectos $\sqrt{2}$ veces menores.

## Definición

:::definicion[Curva de potencia]
La **curva de potencia** de una prueba es la gráfica de $\pi(\theta) = P_\theta(\text{rechazar } H_0)$ como función del parámetro. Una prueba de nivel $\alpha$ cumple $\pi(\theta) \le \alpha$ en $\Theta_0$; es **insesgada** si además $\pi(\theta) \ge \alpha$ en $\Theta_1$.
:::

Para la prueba $z$ bilateral la curva es simétrica alrededor de $\delta = 0$; para la de cola derecha es creciente y vale menos que $\alpha$ para efectos negativos.

:::nota[Qué significa cada símbolo]
- $\pi(\theta)$: probabilidad de rechazar cuando el parámetro vale $\theta$.
- $\delta$: efecto estandarizado; $n$: tamaño de muestra; $\alpha$: nivel; $\Phi$: normal estándar.
- $\Theta_0$, $\Theta_1$: valores bajo la nula y la alternativa.
:::

## Cómo usar la visualización

Tres curvas para $n = 16$, 32 y 64, al nivel 0.05. Un punto recorre el eje del efecto y las lecturas dan la potencia de cada tamaño y el $n$ necesario para 80 %.

Experimentos sugeridos:

1. En $\delta = 0$ las tres curvas valen 0.05.
2. En $\delta = 0.5$: con $n = 16$ la potencia es 0.52, con 32 es 0.81 y con 64 es 0.98.
3. Cambiar a cola derecha: las curvas suben más rápido a la derecha y caen bajo $\alpha$ a la izquierda.

## Ejemplo

Prueba $z$ bilateral al 5 % con $n = 16$.

1. $\delta = 0.25$: $\delta\sqrt{n} = 1$, potencia $1 - \Phi(0.96) + \Phi(-2.96) = 0.17$.
2. $\delta = 0.5$: $\delta\sqrt{n} = 2$, potencia $0.52$.
3. $\delta = 0.75$: $\delta\sqrt{n} = 3$, potencia $0.85$.
4. $\delta = 1$: $\delta\sqrt{n} = 4$, potencia $0.98$.
5. La curva cruza 0.8 cerca de $\delta = 0.70$: es el efecto mínimo detectable con 80 % de potencia.

:::figura[Curvas de potencia con n = 16, 32 y 64 al nivel 0.01: más exigencia desplaza las curvas hacia efectos mayores.]{componente="HypothesisTestViz"}
```yaml
modo: curva-potencia
n: 16
alfa: 0.01
```
:::

## Propiedades

- **Valor en la nula:** $\pi(0) = \alpha$.
- **Monotonía:** en pruebas razonables crece al alejarse de la nula.
- **Escala $\sqrt{n}$:** la curva depende de $\delta\sqrt{n}$, así que cuadruplicar $n$ reduce a la mitad el efecto mínimo detectable.
- **Comparación de pruebas:** con el mismo nivel, la prueba con la curva más alta es preferible.

:::figura[Prueba de cola derecha con n = 16: potencia alta para efectos positivos y menor que alfa para los negativos.]{componente="HypothesisTestViz"}
```yaml
modo: curva-potencia
n: 16
colas: mayor
```
:::

## Errores comunes

- **Reportar una sola potencia sin decir para qué efecto.** La potencia solo tiene sentido junto al efecto supuesto.
- **Leer la curva como probabilidad de que la alternativa sea cierta.** Es la probabilidad de rechazar dado un valor del parámetro.
- **Ignorar el lado equivocado en pruebas unilaterales.** Una prueba de cola derecha no detecta efectos negativos.

:::figura[Con 4 observaciones por estudio la curva es tan plana que solo efectos enormes se detectan con frecuencia.]{componente="HypothesisTestViz"}
```yaml
modo: curva-potencia
n: 4
```
:::

## Conexiones

La curva extiende la [[potencia-estadistica]] a todos los valores del parámetro, con altura [[nivel-de-significancia|alfa]] en la nula. Se usa en el [[analisis-de-potencia-y-tamano-de-muestra]] y para comparar pruebas, como en las [[pruebas-uniformemente-mas-potentes]].

## Formulario

:::formula[Curva de potencia de la prueba z bilateral]
$$
\pi(\delta) = 1 - \Phi\big(z_{1-\alpha/2} - \delta\sqrt{n}\big) + \Phi\big(-z_{1-\alpha/2} - \delta\sqrt{n}\big)
$$

- $\pi(\delta)$: probabilidad de rechazar cuando el efecto es $\delta$; $\delta$: efecto estandarizado; $n$: tamaño; $\Phi$: distribución normal estándar; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha; $\alpha$: nivel.
:::

:::formula[Efecto mínimo detectable]
$$
\delta_{\min} = \frac{z_{1-\alpha/2} + z_{1-\beta}}{\sqrt{n}}
$$

- $\delta_{\min}$: menor efecto que se detecta con potencia $1 - \beta$; $n$: tamaño; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha; $z_{1-\beta}$: cuantil normal de la potencia deseada.
:::
